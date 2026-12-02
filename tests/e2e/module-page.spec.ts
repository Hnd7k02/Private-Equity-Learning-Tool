/**
 * Module pages after the design uplift (Phase D): first screen on phones, the stepper shows the
 * current step, the section rail from 1180 px (sticky, key numbers mark the text, terms open the
 * glossary popover), labs keep the full width next to it, the Merksatz card with the done chip,
 * the pager card, the quiz feedback without a doubled verdict and the result with takeaways.
 */
import type { Page } from '@playwright/test';
import { MODULES } from '../../src/data/modules';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';

const isPhone = (name: string) => name.includes('390') || name.includes('iphone');

async function topOf(page: Page, sel: string): Promise<number> {
  return page
    .locator(sel)
    .first()
    .evaluate((el) => el.getBoundingClientRect().top);
}

test.describe('module page: first screen and stepper', () => {
  test('phone: first content heading and the current step on the first screen', async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), 'phone layout');
    await page.goto('module/01-landkarte/2/');
    expect(await topOf(page, '.sec-title')).toBeLessThanOrEqual(330);
    await expect(page.locator('.mod-lead')).toBeHidden();

    await page.goto('module/03-j-kurve/quiz/');
    const chip = page.locator('.stepper [aria-current="step"]');
    const box = (await chip.boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    await hydrated(page, '[data-quiz="quiz"]');
    const prompt = page.locator('.qz-prompt');
    const p = (await prompt.boundingBox())!;
    expect(p.y + p.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  });

  test('phone: no horizontal scroll on any section or quiz page', async ({ page }, info) => {
    test.skip(!isPhone(info.project.name), 'phone layout');
    test.setTimeout(120_000);
    for (const m of MODULES)
      for (const s of ['1', '2', '3', '4', 'quiz']) {
        await page.goto(`module/${m.slug}/${s}/`);
        await expectNoHorizontalScroll(page);
      }
  });
});

test.describe('module page: section rail', () => {
  test('desktop: rail stays in view, key numbers mark the text, terms open the popover', async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1180, 'rail from 1180 px');
    await page.goto('module/05-waterfall/2/');
    const rail = page.locator('.mod-rail');
    await expect(rail).toBeVisible();
    await expect(rail.locator('[data-rail-step="2"]')).toHaveAttribute('aria-current', 'step');
    // reading column and rail side by side, no empty right third
    const article = (await page.locator('.mod-article').boundingBox())!;
    const r = (await rail.boundingBox())!;
    expect(r.x).toBeGreaterThan(article.x + 600);

    // sticky: after scrolling down the rail is still at the top of the viewport
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => topOf(page, '.mod-rail')).toBeLessThan(140);
    expect(await topOf(page, '.mod-rail')).toBeGreaterThan(40);

    // key number: hover marks every occurrence in the text, click scrolls to it
    const tile = rail.locator('[data-hl-num="m05.pref"]');
    await tile.hover();
    await expect(page.locator('.prose .num[data-num="m05.pref"][data-hl]').first()).toBeVisible();
    await tile.click();
    await expect(page.locator('.prose .num[data-num="m05.pref"]').first()).toBeInViewport();

    // a term chip opens the glossary popover
    await rail.locator('.rail-term[data-gloss="waterfall"]').click();
    await expect(page.locator('.gloss-pop')).toBeVisible();
    await expect(page.locator('.gloss-pop')).toContainText('Waterfall');
    await page.keyboard.press('Escape');
    await expect(page.locator('.gloss-pop')).toHaveCount(0);
    await expectNoA11yViolations(page);
  });

  test('desktop: labs keep the full module width next to the rail', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1180, 'rail from 1180 px');
    await page.goto('module/05-waterfall/3/');
    const lab = (await page.locator('.lab-shell').boundingBox())!;
    const prose = (await page.locator('.prose > p').first().boundingBox())!;
    expect(lab.width).toBeGreaterThan(prose.width + 300);
    await expectNoHorizontalScroll(page);
  });

  test('phone: «Auf einen Blick» follows the article with numbers and terms', async ({
    page,
  }, info) => {
    test.skip(!isPhone(info.project.name), 'phone layout');
    await page.goto('module/05-waterfall/2/');
    const rail = page.locator('.mod-rail');
    await rail.scrollIntoViewIfNeeded();
    await expect(rail.locator('.rail-title')).toBeVisible();
    await expect(rail.locator('.rail-steps')).toBeHidden();
    await expect(rail.locator('.rail-num')).toHaveCount(3);
    await expect(rail.locator('.rail-term').first()).toBeVisible();
  });
});

test.describe('module page: end of a section', () => {
  test('Merksatz card shows the done chip, pager card leads on', async ({ page }) => {
    await page.goto('');
    await page.evaluate(() => localStorage.removeItem('dp-progress-v1'));
    await page.goto('module/03-j-kurve/2/');
    const chip = page.locator('.takeaway [data-section-done]');
    await expect(chip).toBeHidden();
    await page.locator('[data-section-end]').scrollIntoViewIfNeeded();
    await expect(chip).toBeVisible();
    const next = page.locator('.pager [data-pager-next]');
    await expect(next).toHaveAttribute('href', /03-j-kurve\/3\/$/);
    await expect(next).toContainText('Nächster Abschnitt');
    await expect(page.locator('.pager a[rel="prev"]')).toHaveAttribute('href', /03-j-kurve\/1\/$/);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('module page: quiz feedback', () => {
  test('a wrong answer shows one verdict, the result shows ring and takeaways', async ({
    page,
  }) => {
    await page.goto('module/05-waterfall/quiz/');
    await hydrated(page, '[data-quiz="quiz"]');
    const quiz = page.locator('[data-quiz="quiz"]');
    for (let i = 0; i < 4; i++) {
      await expect(quiz).toHaveAttribute('data-index', String(i));
      await quiz.locator('.qz-opt[data-option="0"]').click();
      const feedback = quiz.locator('.qz-feedback');
      await expect(feedback).toBeVisible();
      const text = (await feedback.textContent()) ?? '';
      expect(text).not.toMatch(/Nicht ganz\.\s*(Nein|Fast|Nicht ganz)\b/);
      expect(text).not.toMatch(/Richtig\.\s*Richtig\b/);
      await expect(quiz.locator('.qz-dots li').nth(i)).toHaveAttribute(
        'data-state',
        /correct|wrong/,
      );
      await expect(quiz.locator('[data-next]')).toBeInViewport();
      await quiz.locator('[data-next]').click();
    }
    await expect(quiz).toHaveAttribute('data-state', 'result');
    await expect(quiz.locator('.qz-ring')).toBeVisible();
    await expect(quiz.locator('.qz-takeaways li')).toHaveCount(4);
    await expectNoA11yViolations(page);
  });
});
