/**
 * Every internal link of the file leads somewhere: in every page and in the header and footer,
 * a hash route names a packed page or an alias, and its anchor exists on the target page.
 * Static check of the data block, no browser needed (runs once).
 *
 * Adapted from Forward First, tests/offline/links.spec.ts (Hnd7k02/FX-and-ETD-Learning-File).
 */
import { expect, packed, test } from './fixtures';

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/');

/** Internal links of a piece of markup: hash routes ("#/…") and leftover site paths ("/…"). */
function links(html: string): string[] {
  return [...html.matchAll(/<(?:a|form)\b[^>]*\s(?:href|action)="([^"]+)"/g)]
    .map((m) => decode(m[1]!))
    .filter((h) => /^#?\/(?!\/)/.test(h));
}

// Playwright needs the object pattern for the fixtures argument
// eslint-disable-next-line no-empty-pattern
test('every internal link names a page and an anchor that exist', ({}, info) => {
  test.skip(info.project.name !== 'chromium-1440', 'static check runs once');
  const { pages, aliases, chrome } = packed();
  const ids = (route: string) =>
    new Set([...(pages[route]?.h ?? '').matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]!)));
  const sources: [string, string][] = [
    ...Object.entries(pages).map(([r, p]) => [r, p.h] as [string, string]),
    ['header', chrome.top],
    ['footer', chrome.footer],
  ];
  const broken: string[] = [];
  let checked = 0;
  for (const [from, html] of sources) {
    for (const raw of links(html)) {
      checked++;
      if (!raw.startsWith('#/')) {
        broken.push(`${from} → ${raw}: not rewritten to a hash route`);
        continue;
      }
      const href = raw.slice(1);
      const [pathQuery, anchor] = href.split('#');
      const path = pathQuery!.split('?')[0]!;
      const route = pages[path] ? path : aliases[path];
      if (!route || !pages[route]) {
        broken.push(`${from} → ${href}: no such page`);
        continue;
      }
      if (anchor && !ids(route).has(decodeURIComponent(anchor))) {
        broken.push(`${from} → ${href}: no anchor #${anchor}`);
      }
    }
  }
  expect(checked).toBeGreaterThan(500);
  expect(broken).toEqual([]);
});
