/**
 * QA (§2, §8.1): prefers-reduced-motion. The Fund-Zeitraffer jumps to the end, no CSS
 * animation or transition keeps running after interactions, and cross-document view
 * transitions are off.
 */
import type { Page } from '@playwright/test';
import { test, expect, hydrated } from './fixtures';

/** Animations (CSS animations, transitions, WAAPI) that are still running and longer than 50 ms. */
async function runningAnimations(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => {
        if (a.playState !== 'running') return false;
        const timing = a.effect?.getComputedTiming();
        const d = Number(timing?.duration ?? 0);
        return d > 50 || timing?.iterations === Infinity;
      })
      .map((a) => {
        const target = (a.effect as KeyframeEffect | null)?.target as Element | null;
        const name =
          (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? a.id;
        return `${name} on ${target?.tagName.toLowerCase()}.${target?.getAttribute('class') ?? ''}`;
      }),
  );
}

/** Records whether the new document was revealed with a view transition. */
async function trackViewTransitions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __vt: boolean | null }).__vt = null;
    window.addEventListener('pagereveal', (e) => {
      (window as unknown as { __vt: boolean | null }).__vt = !!(
        e as Event & { viewTransition?: unknown }
      ).viewTransition;
    });
  });
}

test.describe('reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('Fund-Zeitraffer: play jumps to the end, nothing keeps moving', async ({ page }) => {
    await page.goto('');
    const fig = page.locator('.zr').first();
    await fig.scrollIntoViewIfNeeded();
    await hydrated(page, '.zr');
    const play = fig
      .locator('[data-state]')
      .filter({ hasText: /Abspielen|Pause|Weiter/ })
      .first();
    await play.click();
    await expect(fig.locator('[data-kpi="year"]')).toContainText('12');
    expect(await runningAnimations(page)).toEqual([]);
  });

  test('home and module pages: no running animations after interactions', async ({ page }) => {
    await page.goto('');
    await hydrated(page, '[data-path]');
    // the curve with stations only from 900 px, below a list with row buttons
    if ((page.viewportSize()?.width ?? 0) < 760) await page.locator('.lp-row-btn').nth(3).click();
    else await page.locator('[data-station="3"]').click();
    expect(await runningAnimations(page), 'home').toEqual([]);

    await page.goto('module/05-waterfall/3/');
    const summaries = page.locator('main details > summary');
    for (let i = 0; i < Math.min(await summaries.count(), 4); i++) {
      await summaries.nth(i).scrollIntoViewIfNeeded();
      await summaries.nth(i).click();
    }
    expect(await runningAnimations(page), 'module disclosures').toEqual([]);
  });

  for (const lab of ['lbo', 'waterfall', 'j-kurve', 'evergreen', 'kapitalstruktur', 'pacing']) {
    test(`${lab}: scenario switches land at once`, async ({ page }) => {
      await page.goto(`labore/${lab}/`);
      await hydrated(page, `[data-lab="${lab}"]`);
      const chips = page.locator(`[data-lab="${lab}"] .lab-scenarios button[aria-pressed]`);
      const n = await chips.count();
      for (let i = n - 1; i >= 0; i--) {
        await chips.nth(i).click();
        // values land in the same frame: the KPI text is stable right after the click
        const a = await page.locator(`[data-lab="${lab}"] .kpi-row`).first().innerText();
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
        const b = await page.locator(`[data-lab="${lab}"] .kpi-row`).first().innerText();
        expect(b, `${lab} chip ${i}: KPIs settled at once`).toBe(a);
        expect(await runningAnimations(page), `${lab} chip ${i}`).toEqual([]);
      }
    });
  }

  test('atlas gallery: sorting does not animate', async ({ page }) => {
    await page.goto('gp-atlas/');
    await hydrated(page, '.at-card');
    const sort = page.locator('main button[aria-pressed], main select').first();
    await sort.scrollIntoViewIfNeeded();
    await page.locator('main button[aria-pressed="false"]').first().click();
    expect(await runningAnimations(page)).toEqual([]);
  });

  test('cross-document view transitions are off', async ({ page }) => {
    await trackViewTransitions(page);
    await page.goto('');
    await page.locator('header a[href$="/labore/"]').first().click();
    await expect(page).toHaveURL(/\/labore\/$/);
    expect(await page.evaluate(() => (window as unknown as { __vt: unknown }).__vt)).not.toBe(true);
  });
});
