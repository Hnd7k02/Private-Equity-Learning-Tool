/**
 * QA (§5, §14 Fehlerjagd): deep links and navigation. Every route linked from the home page and
 * the module pages answers 200, every in-site anchor exists, /module/<slug>/ forwards to
 * section 1, unknown URLs show the 404 page, the back button restores the previous page and
 * the glossary search takes ?q=.
 */
import { test, expect, expectNoA11yViolations, expectNoHorizontalScroll } from './fixtures';
import { GLOSSARY } from '../../src/data/glossary';
import { isPhone } from './device';

const BASE = '/Private-Equity-Learning-Tool/';
const SLUGS = [
  '01-landkarte',
  '02-fondsstruktur',
  '03-j-kurve',
  '04-buyout-lbo',
  '05-waterfall',
  '06-kennzahlen',
  '07-spektrum',
  '08-private-credit',
  '09-secondaries-evergreen',
  '10-portfolio',
];

function hrefs(html: string): string[] {
  return [...html.matchAll(/\shref="([^"]+)"/g)].map((m) => m[1]!.replace(/&amp;/g, '&'));
}
function ids(html: string): Set<string> {
  return new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));
}

test.describe('routes and deep links', () => {
  test('crawl: every linked route answers 200 and every anchor exists', async ({
    request,
    baseURL,
  }, info) => {
    test.skip(isPhone(info.project.name), 'same HTML for every viewport');
    test.setTimeout(180_000);
    const origin = new URL(baseURL!).origin;
    const queue = [
      BASE,
      ...SLUGS.flatMap((s) => [1, 2, 3, 4, 'quiz'].map((n) => `${BASE}module/${s}/${n}/`)),
    ];
    const seen = new Map<string, Set<string>>(); // path -> ids
    const anchors: Array<{ from: string; path: string; hash: string }> = [];
    const bad: string[] = [];
    while (queue.length && seen.size < 300) {
      const path = queue.shift()!;
      if (seen.has(path)) continue;
      const res = await request.get(`${origin}${path}`, { maxRedirects: 0 });
      if (res.status() !== 200) {
        bad.push(`${path} → ${res.status()}`);
        seen.set(path, new Set());
        continue;
      }
      const type = res.headers()['content-type'] ?? '';
      if (!type.includes('text/html')) {
        seen.set(path, new Set());
        continue;
      }
      const html = await res.text();
      seen.set(path, ids(html));
      for (const h of hrefs(html)) {
        if (/^(mailto:|tel:|javascript:)/.test(h)) continue;
        const u = new URL(h, `${origin}${path}`);
        if (u.origin !== origin) continue;
        expect.soft(u.pathname.startsWith(BASE), `${path}: link outside base ${h}`).toBe(true);
        if (/\.(svg|png|css|js|xml|txt|woff2?)$/.test(u.pathname)) continue;
        if (u.hash.length > 1)
          anchors.push({ from: path, path: u.pathname, hash: u.hash.slice(1) });
        if (!seen.has(u.pathname)) queue.push(u.pathname);
      }
    }
    expect(bad, 'routes not answering 200').toEqual([]);
    expect(seen.size, 'pages crawled').toBeGreaterThan(70);
    const missing = anchors
      .filter((a) => seen.has(a.path) && !seen.get(a.path)!.has(decodeURIComponent(a.hash)))
      .map((a) => `${a.from} → ${a.path}#${a.hash}`);
    expect([...new Set(missing)], 'anchors without target').toEqual([]);
  });

  test('glossary: every term of the auto-linker has its #term- anchor', async ({ page }) => {
    await page.goto('glossar/');
    // the auto-linker bundles src/data/glossary.ts (no longer a JSON block in every page)
    const ids = GLOSSARY.map((e) => `term-${e.id}`);
    expect(ids.length).toBeGreaterThan(100);
    const missing = await page.evaluate(
      (list) => list.filter((id) => !document.getElementById(id)),
      ids,
    );
    expect(missing).toEqual([]);
    // a deep link to a term lands on it, visible below the sticky header
    await page.goto('glossar/#term-carry');
    const target = page.locator('#term-carry');
    await expect(target).toBeInViewport();
    const covered = await target.evaluate((el) => {
      const header = document.querySelector('header')!.getBoundingClientRect().bottom;
      return el.getBoundingClientRect().top < header;
    });
    expect(covered, 'term hidden under the sticky header').toBe(false);
  });

  test('about: #methodik and #src- deep links land below the sticky header', async ({ page }) => {
    for (const hash of ['methodik', 'src-takahashi-alexander-2002']) {
      await page.goto(`ueber/#${hash}`);
      const target = page.locator(`#${hash}`);
      await expect(target).toBeVisible();
      await expect
        .poll(() =>
          target.evaluate((el) => {
            const header = document.querySelector('header')!.getBoundingClientRect().bottom;
            return Math.round(el.getBoundingClientRect().top - header);
          }),
        )
        .toBeGreaterThanOrEqual(0);
    }
  });

  test('sticky header never covers the focused element (Shift+Tab)', async ({ page }) => {
    await page.goto('glossar/');
    await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('main a[href], main button')];
      window.scrollTo(0, document.body.scrollHeight);
      all[all.length - 1]!.focus();
    });
    const hidden: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Shift+Tab');
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const header = document.querySelector('header')!;
        if (header.contains(el) || el === document.body) return null;
        const b = el.getBoundingClientRect();
        return b.bottom <= header.getBoundingClientRect().bottom + 1
          ? (el.textContent ?? '').trim().slice(0, 40)
          : null;
      });
      if (r) hidden.push(r);
    }
    expect(hidden, 'focused elements hidden under the header').toEqual([]);
  });

  test('/module/<slug>/ forwards to section 1 for every module', async ({ page }) => {
    for (const s of SLUGS) {
      await page.goto(`module/${s}/`);
      await expect(page).toHaveURL(new RegExp(`/module/${s}/1/$`));
      await expect(page.locator('h1')).toHaveCount(1);
    }
  });

  test('unknown URLs show the 404 page with a way home', async ({ page }) => {
    for (const path of ['gibt-es-nicht/', 'module/99-nichts/1/', 'module/05-waterfall/9/']) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(404);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main a[href]').first()).toBeVisible();
      await expect(page.locator('footer')).toContainText('Keine Anlageberatung');
    }
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });

  test('back button restores the previous page', async ({ page }) => {
    await page.goto('');
    await page.locator('header a[href$="/labore/"]').first().click();
    await expect(page).toHaveURL(/\/labore\/$/);
    await page.locator('main a[href*="/labore/lbo/"]').first().click();
    await expect(page).toHaveURL(/\/labore\/lbo\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/labore\/$/);
    await expect(page.locator('h1')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${BASE}$`));
    await expect(page.locator('h1')).toContainText('Private Markets');
    await page.goForward();
    await expect(page).toHaveURL(/\/labore\/$/);
    // pager within a module, then back
    await page.goto('module/05-waterfall/2/');
    await page.locator('.pager a[rel="next"]').click();
    await expect(page).toHaveURL(/05-waterfall\/3\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/05-waterfall\/2\/$/);
    await expect(page.locator('[data-step="2"]')).toHaveAttribute('aria-current', 'step');
  });

  test('glossary ?q= with spaces, umlauts and markup', async ({ page }) => {
    await page.goto('glossar/?q=management%20fee');
    await expect(page.locator('#glossary-q')).toHaveValue('management fee');
    await expect(page.locator('[data-term]:visible').first()).toBeVisible();
    await page.goto('glossar/?q=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E');
    await expect(page.locator('#glossary-q')).toHaveValue('<img src=x onerror=alert(1)>');
    await expect(page.locator('[data-empty]')).toBeVisible();
    await expect(page.locator('main img[src="x"]')).toHaveCount(0);
    // clearing the field shows everything and drops ?q= from the URL
    await page.locator('#glossary-q').fill('');
    await expect(page).not.toHaveURL(/\?q=/);
    await expect(page.locator('[data-empty]')).toBeHidden();
    // a link to an entry from the search result
    await page.goto('glossar/?q=hurdle');
    const hit = page.locator('[data-term]:visible').first();
    await expect(hit).toContainText(/Hurdle/i);
  });
});
