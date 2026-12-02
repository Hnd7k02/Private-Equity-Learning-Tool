/**
 * Home page, Phase D: the hero «Fonds-Monitor» (autoplay only in view, pause on hover and focus,
 * reduced motion static), the hand-over to the Fund-Zeitraffer and no layout shift.
 */
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';
import { isPhone } from './device';

const HM = '[data-hero-monitor]';
const year = (page: Page) => page.locator(HM).getAttribute('data-year').then(Number);

test.describe('hero Fonds-Monitor', () => {
  test('autoplays from year 1 while in view and pauses on hover', async ({ page }, info) => {
    test.setTimeout(30_000);
    await page.goto('');
    await hydrated(page, HM);
    const hm = page.locator(HM);
    await expect(hm).toHaveAttribute('data-playing', 'true', { timeout: 5_000 });
    await expect.poll(() => year(page), { timeout: 6_000 }).toBeGreaterThan(1);
    if (!isPhone(info.project.name)) {
      await hm.hover();
      await expect(hm).toHaveAttribute('data-playing', 'false');
      const held = await year(page);
      await page.waitForTimeout(1_900);
      expect(await year(page)).toBe(held);
      await page.mouse.move(2, 400);
      await expect(hm).toHaveAttribute('data-playing', 'true');
    }
    // the pause button stops it for good
    const pause = hm.locator('.hm-pause');
    await pause.click();
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await page.mouse.move(2, 400);
    await expect(hm).toHaveAttribute('data-playing', 'false');
    await expectNoA11yViolations(page, HM);
  });

  test('stops when scrolled out of view', async ({ page }) => {
    await page.goto('');
    await hydrated(page, HM);
    await expect(page.locator(HM)).toHaveAttribute('data-playing', 'true', { timeout: 5_000 });
    await page.locator('#lernpfad').scrollIntoViewIfNeeded();
    await expect(page.locator(HM)).toHaveAttribute('data-playing', 'false');
  });

  test('year buttons step and announce, numbers from the core', async ({ page }) => {
    await page.goto('');
    await hydrated(page, HM);
    const hm = page.locator(HM);
    await hm.locator('.hm-pause').click();
    const before = await year(page);
    const next = hm.getByRole('button', { name: 'Ein Jahr vor' });
    if (before < 12) {
      await next.click();
      await expect(hm).toHaveAttribute('data-year', String(before + 1));
    }
    await hm.getByRole('button', { name: 'Ein Jahr zurück' }).click();
    await expect(hm.locator('[aria-live="polite"]')).toContainText('Jahr');
    // year 4 is the trough of the example fund
    for (let i = 0; i < 12; i++) {
      if ((await year(page)) <= 4) break;
      await hm.getByRole('button', { name: 'Ein Jahr zurück' }).click();
    }
    while ((await year(page)) < 4) await next.click();
    await expect(hm.locator('.hm-kpi.is-net .sr-only')).toHaveText('−USD 796’324');
  });

  test('reduced motion: year 12, nothing plays', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('');
    await hydrated(page, HM);
    const hm = page.locator(HM);
    await expect(hm).toHaveAttribute('data-year', '12');
    await expect(hm).toHaveAttribute('data-playing', 'false');
    await expect(hm.locator('.hm-pause')).toHaveCount(0);
    await expect(hm.locator('.hm-dots')).toHaveCount(0);
  });

  test('«Im Zeitraffer ansehen» hands the year to the Zeitraffer', async ({ page }) => {
    await page.goto('');
    await hydrated(page, HM);
    const hm = page.locator(HM);
    await hm.locator('.hm-pause').click();
    while ((await year(page)) > 5)
      await hm.getByRole('button', { name: 'Ein Jahr zurück' }).click();
    while ((await year(page)) < 5) await hm.getByRole('button', { name: 'Ein Jahr vor' }).click();
    await hm.locator('.hm-link').click();
    await expect(page).toHaveURL(/#zeitraffer$/);
    await expect(page.locator('[data-kpi="year"] dd .sr-only')).toHaveText('05 / 12', {
      timeout: 6_000,
    });
  });

  test('no layout shift while the hero hydrates', async ({ page, browser }) => {
    // the server-rendered card (no JavaScript) and the hydrated card have the same box
    await page.goto('');
    const url = page.url();
    const vp = page.viewportSize()!;
    const ssrCtx = await browser.newContext({ viewport: vp, javaScriptEnabled: false });
    const ssr = await ssrCtx.newPage();
    await ssr.goto(url);
    await ssr.evaluate(() => document.fonts.ready);
    const before = (await ssr.locator(HM).boundingBox())!;
    const zrBefore = (await ssr.locator('[data-figure="zeitraffer"]').boundingBox())!;
    await ssrCtx.close();
    await hydrated(page, HM);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const after = (await page.locator(HM).boundingBox())!;
    expect(Math.abs(after.height - before.height)).toBeLessThan(1);
    expect(Math.abs(after.y - before.y)).toBeLessThan(1);
    // the Zeitraffer card below starts at the same place
    const zrAfter = (await page.locator('[data-figure="zeitraffer"]').boundingBox())!;
    expect(Math.abs(zrAfter.y - zrBefore.y)).toBeLessThan(1);
    await expectNoHorizontalScroll(page);
  });
});

const SEED = {
  v: 1,
  sections: {
    '01-landkarte/1': true,
    '01-landkarte/2': true,
    '01-landkarte/3': true,
    '01-landkarte/4': true,
    '02-fondsstruktur/1': true,
    '02-fondsstruktur/2': true,
    '02-fondsstruktur/3': true,
    '02-fondsstruktur/4': true,
    '03-j-kurve/1': true,
    '03-j-kurve/2': true,
    '03-j-kurve/3': true,
    '03-j-kurve/4': true,
    '04-buyout-lbo/1': true,
    '04-buyout-lbo/2': true,
  },
  quiz: {
    '01-landkarte': { best: 4, total: 4, passed: true },
    '02-fondsstruktur': { best: 3, total: 4, passed: true },
  },
  last: { slug: '04-buyout-lbo', section: '3' },
};

test.describe('visible learning progress', () => {
  test('first visit: an empty ring, no bare 0 %', async ({ page }) => {
    await page.goto('');
    await hydrated(page, '[data-progress-meter]');
    const meter = page.locator('[data-progress-meter]');
    await expect(meter).toHaveAttribute('data-started', 'false');
    await expect(meter).toContainText('Noch nicht gestartet');
    await expect(meter).toContainText('2½');
    await expect(page.locator('main')).not.toContainText(/(^|\s)0\s?%/);
    await expect(page.locator('.hero-cta')).toContainText('Mit 01 Landkarte starten');
  });

  test('with progress: ring, «Du bist hier», walked curve, resume preview', async ({
    page,
  }, info) => {
    await page.addInitScript((seed) => {
      localStorage.setItem('dp-progress-v1', JSON.stringify(seed));
    }, SEED);
    await page.goto('');
    // the hero button continues where the path is open (module 03: quiz open)
    await expect(page.locator('.hero-cta')).toContainText('Weiter mit 03 J-Kurve');
    await hydrated(page, '[data-progress-meter]');
    const meter = page.locator('[data-progress-meter]');
    await expect(meter).toHaveAttribute('data-percent', '32');
    await expect(meter).toContainText('2 von 10 Modulen');
    await expect(meter.locator('a')).toHaveAttribute('href', /04-buyout-lbo\/3\/$/);
    await hydrated(page, '[data-path]');
    await expect(page.locator('[data-path]')).toHaveAttribute('data-journey', 'started');
    await expect(page.locator('[data-resume-title]')).toContainText('Buyout');
    await expect(page.locator('[data-resume-cta]')).toContainText('Weiter mit 3 Bridge');
    if (isPhone(info.project.name)) {
      await expect(page.locator('.lp-row-btn').nth(3)).toHaveAttribute('aria-expanded', 'true');
    } else {
      await expect(page.locator('.lp-here')).toBeVisible();
      const here = (await page.locator('.lp-here').boundingBox())!;
      const st = (await page.locator('[data-station="3"]').boundingBox())!;
      expect(Math.abs(here.x + here.width / 2 - (st.x + st.width / 2))).toBeLessThan(2);
      expect(here.y + here.height).toBeLessThan(st.y);
      await expect(page.locator('.lp-seg.is-walked')).toHaveCount(3);
    }
    await expectNoA11yViolations(page, '#lernpfad');
  });

  test('the preview keeps its height while stepping through the stations', async ({
    page,
  }, info) => {
    test.skip(isPhone(info.project.name), 'curve only from 760 px');
    await page.goto('');
    await hydrated(page, '[data-path]');
    const wrap = page.locator('.lp-preview-wrap');
    const heights = new Set<number>();
    for (let i = 0; i < 10; i++) {
      await page.locator(`[data-station="${i}"]`).click();
      heights.add(Math.round((await wrap.boundingBox())!.height));
    }
    expect(heights.size).toBe(1);
  });
});
