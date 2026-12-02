/**
 * Regression tests for the findings of the independent M4 review (router and state, iPad), each
 * confirmed by a skeptic before the fix (docs/OFFLINE.md §7, DECISIONS D-49).
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { currentRoute, expect, islandsMounted, test } from './fixtures';
import { isPhone } from './device';

test('R1: the header stays at the top while the page scrolls', async ({ page, open }, info) => {
  test.skip(isPhone(info.project.name), 'phones: the header hides on scroll down by design');
  await open('/glossar/');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect
    .poll(() =>
      page.evaluate(() => document.querySelector('header.topnav')!.getBoundingClientRect().top),
    )
    .toBe(0);
  // the glossary bar sticks right below it, with no empty band in between
  const gap = await page.evaluate(() => {
    const h = document.querySelector('header.topnav')!.getBoundingClientRect();
    const b = document.querySelector('[data-gl-bar]')!.getBoundingClientRect();
    return Math.round(b.top - h.bottom);
  });
  expect(Math.abs(gap)).toBeLessThanOrEqual(1);
});

test('R2: picking a result in the «G» overlay closes it and shows the entry', async ({
  page,
  open,
}) => {
  await open('/module/04-buyout-lbo/1/');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  const overlay = page.locator('dialog.gloss-overlay');
  await expect(overlay).toBeVisible();
  await page.locator('#gloss-search').fill('Hurdle');
  await overlay.locator('a[href^="#/glossar/"]').first().click();
  await expect(overlay).toBeHidden();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/glossar/');
  const target = page.locator('.gl-entry[data-target]');
  await expect(target).toBeVisible();
  await expect(target).toBeFocused();
});

test('R2: a result link without the query of a filtered glossary shows all entries', async ({
  page,
  open,
}) => {
  await open('/glossar/?q=ebitda');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  await page.locator('#gloss-search').fill('Hurdle');
  await page.locator('dialog.gloss-overlay a[href^="#/glossar/#term-"]').first().click();
  await expect(page.locator('#glossary-q')).toHaveValue('');
  await expect(page.locator('.gl-entry[data-target]')).toBeVisible();
});

test('R3: a route change shows the phone header again', async ({ page, open }, info) => {
  test.skip(!isPhone(info.project.name), 'the header hides only below 768 px');
  await open('/module/03-j-kurve/1/');
  for (let y = 0; y <= 2400; y += 300) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(60);
  }
  await expect(page.locator('header.topnav')).toHaveAttribute('data-hidden', '');
  await page.evaluate(() => {
    const a = document.querySelector<HTMLAnchorElement>('#main a[href="#/module/03-j-kurve/2/"]');
    a?.click();
  });
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/module/03-j-kurve/2/');
  await expect(page.locator('header.topnav')).not.toHaveAttribute('data-hidden', '');
});

test('R5: a deep-linked entry and source are highlighted', async ({ page, open }) => {
  await open('/glossar/#term-hurdle');
  const entry = page.locator('#term-hurdle');
  await expect(entry).toHaveAttribute('data-target', '');
  expect(await entry.evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
  await open('/ueber/#src-jefferies-gsmr-fy2025');
  const src = page.locator('#src-jefferies-gsmr-fy2025');
  expect(await src.evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none');
});

test('R7: a reload keeps the position, a typed address opens at the top', async ({
  page,
  open,
}) => {
  await open('/glossar/');
  await page.evaluate(() => window.scrollTo(0, 2000));
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForFunction(() => window.__DP_READY__ === true);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBeGreaterThan(1900);
  // a typed address (no history state) to a page visited before starts at its top
  await page.evaluate(() => (window.location.hash = '#/labore/'));
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/labore/');
  await page.evaluate(() => (window.location.hash = '#/glossar/'));
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/glossar/');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('R8: a typed query after typing in the search mounts the page again', async ({
  page,
  open,
}) => {
  await open('/glossar/?q=Fee');
  await page.locator('#glossary-q').fill('IRR');
  await expect.poll(() => currentRoute(page)).toBe('/glossar/?q=IRR');
  await page.evaluate(() => (window.location.hash = '#/glossar/?q=Fee'));
  await expect(page.locator('#glossary-q')).toHaveValue('Fee');
});

test('R9: an anchor with an umlaut jumps to its heading', async ({ page, open }) => {
  await open(`/module/07-spektrum/2/#${encodeURIComponent('grössensegmente')}`);
  await expect(page.locator('[id="grössensegmente"]')).toBeInViewport();
});

test('R10: in-page anchors enter the history; a plain #id stays on the page', async ({
  page,
  open,
}) => {
  await open('/ueber/');
  const toc = page.locator('#main a[data-toc="methodik"]').first();
  await expect(toc).toHaveAttribute('href', '#/ueber/#methodik');
  await toc.evaluate((a) => (a as HTMLAnchorElement).click());
  await expect.poll(() => currentRoute(page)).toBe('/ueber/#methodik');
  await expect(page.locator('#methodik')).toBeInViewport();
  await page.goBack();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/ueber/');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);

  await page.evaluate(() => (window.location.hash = '#quellen'));
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/ueber/');
  await expect.poll(() => currentRoute(page)).toBe('/ueber/#quellen');
  await islandsMounted(page);
});

test('I3: a glossary popover near the bottom of the screen stays on screen', async ({
  page,
  open,
}, info) => {
  test.skip(isPhone(info.project.name), 'phones use the bottom sheet');
  await open('/module/04-buyout-lbo/1/');
  const term = page.locator('#main a.gloss').nth(3);
  await term.scrollIntoViewIfNeeded();
  // put the term near the bottom edge of the viewport
  await term.evaluate((a) => {
    const r = a.getBoundingClientRect();
    window.scrollBy(0, r.bottom - window.innerHeight + 40);
  });
  await term.click();
  const pop = page.locator('.gloss-pop');
  await expect(pop).toBeVisible();
  const box = await pop.evaluate((p) => {
    const r = p.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
  });
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.bottom).toBeLessThanOrEqual(box.vh);
});

test('I8: touch screens get 44 px glossary letters and chips', async ({ page, open }) => {
  await open('/glossar/');
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  test.skip(!coarse, 'only for touch screens');
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.gl-az a:not([hidden])')].map((a) => {
      const r = a.getBoundingClientRect();
      return Math.min(r.width, r.height);
    }),
  );
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
});

test('I10: external sources open in a new tab and keep the file open', async ({ page, open }) => {
  await open('/ueber/');
  const links = page.locator('#main a[href^="https://"]');
  expect(await links.count()).toBeGreaterThan(50);
  const bad = await links.evaluateAll(
    (as) =>
      as.filter(
        (a) =>
          a.getAttribute('target') !== '_blank' || !/noopener/.test(a.getAttribute('rel') ?? ''),
      ).length,
  );
  expect(bad).toBe(0);
});

test('PC R3: the «G» overlay starts empty on a new page', async ({ page, open }) => {
  await open('/labore/');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  await page.locator('#gloss-search').fill('Hurdle');
  await page.keyboard.press('Escape');
  await page.locator('#dp-top a.nav-pill', { hasText: 'GP-Atlas' }).click();
  await expect(page.locator('#main')).toHaveAttribute('data-route', '/gp-atlas/');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  await expect(page.locator('#gloss-search')).toHaveValue('');
  await expect(page.locator('dialog.gloss-overlay')).toHaveCount(1);
});

test('PC R4: a copy saved with the overlay open starts clean', async ({ page, open }, info) => {
  test.skip(info.project.name !== 'chromium-1440', 'one browser is enough for the saved copy');
  await open('/module/04-buyout-lbo/1/');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  await page.locator('#gloss-search').fill('Hurdle');
  // «Webpage, Complete»: the live DOM, saved as a file next to nothing else
  const html = await page.content();
  const dir = mkdtempSync(join(tmpdir(), 'dp-saved-'));
  const copy = join(dir, 'Dry Powder.html');
  writeFileSync(copy, html);
  await page.goto(pathToFileURL(copy).href);
  await page.waitForFunction(() => window.__DP_READY__ === true);
  await expect(page.locator('#glossary-data')).toHaveCount(1);
  await expect(page.locator('dialog.gloss-overlay')).toHaveCount(0);
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('g');
  const input = page.locator('#gloss-search');
  await expect(input).toHaveCount(1);
  expect(await input.evaluate((i) => (i as HTMLInputElement).labels?.length ?? 0)).toBe(1);
});

test('PC R5: the waterfall legend swatch keeps its legend size', async ({ page, open }) => {
  await open('/labore/waterfall/');
  await islandsMounted(page);
  const sw = page.locator('svg.ghost-key-sw').first();
  await expect(sw).toBeAttached();
  const box = await sw.evaluate((s) => s.getBoundingClientRect().width);
  expect(box).toBeLessThan(40);
});

test('PC R6: the dark lab stage prints as designed', async ({ page, open }) => {
  await open('/labore/waterfall/');
  await page.emulateMedia({ media: 'print' });
  const adjust = await page
    .locator('.lab-shell')
    .first()
    .evaluate((el) => getComputedStyle(el).getPropertyValue('print-color-adjust'));
  expect(adjust).toBe('exact');
  await page.emulateMedia({ media: 'screen' });
});

test('a deep link opens its glossary entry with the body visible', async ({ page, open }) => {
  await open('/glossar/#term-hurdle');
  const entry = page.locator('#term-hurdle');
  await expect(entry).toHaveAttribute('open', '');
  await expect(entry.locator('.gl-body .gl-en')).toBeVisible();
});
