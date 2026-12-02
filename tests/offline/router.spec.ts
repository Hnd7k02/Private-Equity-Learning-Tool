/**
 * Router, deep links and state of the offline file (docs/OFFLINE.md §3.5 and §5): glossary
 * search from the query (umlauts, spaces), anchors that open their entry and take the focus,
 * back and forward with the scroll position, the 404 page and its search form, the «G»
 * overlay, glossary popovers, the atlas comparison query, progress after a reload, the version
 * on the About page. Runs in every project.
 */
import { currentRoute, expect, islandsMounted, test } from './fixtures';

test('glossary: ?q= with umlauts and spaces filters and keeps the query', async ({
  page,
  open,
}) => {
  await open(`/glossar/?q=${encodeURIComponent('Management Fee')}`);
  const input = page.locator('#glossary-q');
  await expect(input).toHaveValue('Management Fee');
  const visible = page.locator('[data-term]:visible');
  await expect(visible.first()).toBeVisible();
  const n = await visible.count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(155);

  await open(`/glossar/?q=${encodeURIComponent('Gebühr')}`);
  await expect(page.locator('#glossary-q')).toHaveValue('Gebühr');
  await expect(page.locator('[data-term]:visible').first()).toBeVisible();

  // typing writes the query into the hash route, no reload, no history entry
  await page.locator('#glossary-q').fill('Börsengang');
  await expect.poll(() => currentRoute(page)).toBe('/glossar/?q=Börsengang');
});

test('anchors open their target, mark it and move the focus', async ({ page, open }) => {
  await open('/glossar/#term-aum');
  const entry = page.locator('#term-aum');
  await expect(entry).toHaveAttribute('open', '');
  await expect(entry).toHaveAttribute('data-target', '');
  await expect(entry).toBeFocused();
  await expect(entry).toBeInViewport();

  await open('/ueber/#methodik');
  await expect(page.locator('#methodik')).toBeInViewport();
  await expect(page.locator('#methodik')).toBeFocused();
});

test('back and forward restore the page and its scroll position', async ({ page, open }) => {
  await open('/labore/');
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(400);
  const y = await page.evaluate(() => Math.round(window.scrollY));
  await page.locator('#main a[href="#/labore/lbo/"]').first().click();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/labore/lbo/');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('#main')).toBeFocused();
  await expect(page.locator('#dp-announcer')).toHaveText(/LBO-Labor/);

  await page.goBack();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/labore/');
  await expect
    .poll(() => page.evaluate(() => Math.round(window.scrollY)))
    .toBeGreaterThanOrEqual(y - 2);
  await page.goForward();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/labore/lbo/');
  await islandsMounted(page);
});

test('the header marks the section and links stay inside the file', async ({ page, open }) => {
  await open('/gp-atlas/kkr/');
  const active = page.locator('#dp-top a.nav-pill.is-active');
  await expect(active).toHaveText(/GP-Atlas/);
  await expect(active).toHaveAttribute('aria-current', 'page');
  const outside = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
  );
  expect(outside).toEqual([]);
  await page.locator('#dp-top a.nav-pill', { hasText: 'Glossar' }).click();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/glossar/');
  await expect(page.locator('#dp-top a.nav-pill.is-active')).toHaveText(/Glossar/);
});

test('unknown routes show the 404 page; its search form searches the glossary', async ({
  page,
  open,
}) => {
  await open('/gibt-es-nicht/');
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/404/');
  await expect(page.locator('h1')).toContainText('Tiefpunkt erreicht');
  await page.locator('#nf-q').fill('Hurdle Rate');
  await page.locator('#nf-q').press('Enter');
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/glossar/');
  await expect(page.locator('#glossary-q')).toHaveValue('Hurdle Rate');
});

test('module redirect aliases land on section 1', async ({ page, open }) => {
  await open('/module/05-waterfall/');
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/module/05-waterfall/1/');
});

test('glossary popover and «G» overlay work in a module section', async ({ page, open }) => {
  await open('/module/02-fondsstruktur/2/');
  const term = page.locator('#main a.gloss').first();
  await expect(term).toBeVisible();
  await term.click();
  await expect(page.locator('.gloss-pop')).toBeVisible();
  // the click opened the popover: the route did not change
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/module/02-fondsstruktur/2/');
  await page.keyboard.press('Escape');
  await expect(page.locator('.gloss-pop')).toHaveCount(0);

  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  const overlay = page.locator('dialog.gloss-overlay');
  await expect(overlay).toBeVisible();
  await page.locator('#gloss-search').fill('Hurdle');
  const hit = overlay.locator('a[href^="#/glossar/"]').first();
  await expect(hit).toBeVisible();
  await hit.click();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/glossar/');
});

test('atlas comparison reads and writes its query in the hash route', async ({ page, open }) => {
  await open('/gp-atlas/vergleich/?a=advent&b=bain');
  await islandsMounted(page);
  await expect(page.locator('#main')).toContainText('Advent');
  await expect(page.locator('#main')).toContainText('Bain');
  expect(await currentRoute(page)).toMatch(/^\/gp-atlas\/vergleich\/\?a=advent&b=bain/);
});

test('progress is kept after a reload', async ({ page, open }) => {
  await open('/module/01-landkarte/1/');
  await page.locator('[data-section-end]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-section-done]').first()).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('dp-progress-v1'));
  expect(stored).toContain('01-landkarte');
  await page.reload();
  await page.waitForFunction(() => window.__DP_READY__ === true);
  await open('/module/01-landkarte/2/');
  await expect(page.locator('[data-step="1"]').first()).toHaveAttribute('data-state', 'done');
});

test('the About page shows the version of the file', async ({ page, open }) => {
  await open('/ueber/');
  await expect(page.locator('[data-dp-version]')).toHaveText(
    /^Offline-Datei Version \d+ vom \d{2}\.\d{2}\.\d{4}$/,
  );
  await expect(page.locator('[data-disclaimer-about]')).toContainText(
    'Nur zu Bildungszwecken. Keine Anlageberatung. Beispielwerte, keine Marktdaten.',
  );
});
