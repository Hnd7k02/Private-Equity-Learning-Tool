/**
 * Every page of the file is reachable by clicks (docs/OFFLINE.md §5): starting at the home page,
 * the crawler clicks the links it finds (main content, header, footer, links that islands and the
 * glossary script add) until no page is left. Each page enters by a click; only to come back to a
 * page with links to unvisited pages it opens that page directly. On every page: the islands are
 * rendered, there is one h1, the footer has the disclaimer, no console error, no request.
 * At the end all 24 island types have rendered somewhere.
 *
 * Full crawl in Chromium 1440 (work PC) and WebKit iPad portrait (CI); the other projects check a
 * sample of page types in the router tests.
 */
import type { Page } from '@playwright/test';
import { expect, islandsMounted, packed, routes, test } from './fixtures';

const ISLAND_TYPES = 24;

/** Canonical page of a hash route ("#/module/05-waterfall/?x#y" → "/module/05-waterfall/1/"). */
function canonical(href: string): string | null {
  const { pages, aliases } = packed();
  const path = href.replace(/^#/, '').split('#')[0]!.split('?')[0]!;
  if (pages[path]) return path;
  const alias = aliases[path];
  return alias && pages[alias] ? alias : null;
}

async function hashLinks(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href') ?? ''),
  );
}

async function clickLink(page: Page, href: string): Promise<void> {
  const link = page.locator(`a[href="${href.replace(/"/g, '\\"')}"]`).first();
  if (await link.isVisible()) {
    try {
      // short: a link that cannot take a pointer click (hidden, covered) falls back below at once;
      // WebKit ran into the test timeout with 5 s per such link
      await link.click({ timeout: 1500 });
      return;
    } catch {
      // an island re-rendered the link while Playwright waited for it to be stable: click the
      // fresh element below
    }
  }
  // a link inside a closed disclosure or a collapsed menu (or re-rendered): a DOM click goes
  // through the same router path as a pointer click
  await link.evaluate((a) => (a as HTMLAnchorElement).click());
}

test('every page is reachable by clicks; islands render everywhere', async ({
  page,
  open,
}, info) => {
  test.skip(
    !['chromium-1440', 'webkit-ipad-portrait'].includes(info.project.name),
    'full crawl in two browsers',
  );
  test.setTimeout(900_000);
  const all = new Set(routes().filter((r) => r !== '/404/'));
  const visited = new Set<string>(['/']);
  const frontier = new Map<string, { from: string; href: string }>();
  const islands = new Set<string>();
  const problems: string[] = [];
  let current = '/';
  let clicks = 0;
  await open();

  const inspect = async (route: string) => {
    for (const name of await islandsMounted(page)) islands.add(name);
    const h1 = await page.locator('#main h1').count();
    if (h1 !== 1) problems.push(`${route}: ${h1} h1`);
    const footer = (await page.locator('#dp-bottom footer').textContent()) ?? '';
    if (!footer.includes('Nur zu Bildungszwecken. Keine Anlageberatung.')) {
      problems.push(`${route}: footer without disclaimer`);
    }
    for (const href of await hashLinks(page)) {
      const target = canonical(href);
      if (!target) {
        problems.push(`${route}: link ${href} names no page`);
        continue;
      }
      if (!visited.has(target) && !frontier.has(target))
        frontier.set(target, { from: route, href });
    }
  };

  await inspect('/');
  while (frontier.size) {
    // prefer a link on the page that is open; else go back to a page that has one
    let next = [...frontier.entries()].find(([, v]) => v.from === current);
    if (!next) {
      next = [...frontier.entries()][0]!;
      await open(next[1].from);
      current = next[1].from;
    }
    const [target, { href }] = next;
    frontier.delete(target);
    await clickLink(page, href);
    clicks++;
    await expect(page.locator('#main')).toHaveAttribute('data-route', target);
    visited.add(target);
    current = target;
    await inspect(target);
  }

  expect(problems).toEqual([]);
  expect([...all].filter((r) => !visited.has(r))).toEqual([]);
  expect(clicks).toBeGreaterThanOrEqual(all.size - 1);
  expect([...islands].sort()).toHaveLength(ISLAND_TYPES);
});
