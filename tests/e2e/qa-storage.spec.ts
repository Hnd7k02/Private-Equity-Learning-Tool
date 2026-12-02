/**
 * QA (§5, §12): blocked storage. localStorage throws on every access (private mode, blocked
 * site data). Home, module pages, the quiz, the labs and the reset on /ueber/ must work without
 * console errors; progress then lives for the page only.
 */
import type { Page } from '@playwright/test';
import { test, expect, expectNoA11yViolations, hydrated } from './fixtures';

async function blockStorage(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const blocked = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    Object.defineProperty(window, 'localStorage', { get: blocked, configurable: true });
    Object.defineProperty(window, 'sessionStorage', { get: blocked, configurable: true });
  });
}

test.describe('blocked storage', () => {
  test.beforeEach(async ({ page }) => {
    await blockStorage(page);
  });

  test('home: learning path, resume card, continue link', async ({ page }) => {
    await page.goto('');
    await hydrated(page, '[data-path]');
    await hydrated(page, '[data-progress-meter]');
    await expect(page.locator('[data-progress-meter]')).toHaveAttribute('data-percent', '0');
    await expect(page.locator('[data-resume-title]')).not.toBeEmpty();
    await expect(page.locator('a[data-continue-link]').first()).toHaveAttribute(
      'href',
      /01-landkarte\/1\/$/,
    );
  });

  test('module page: section end still shows the done chip', async ({ page }) => {
    await page.goto('module/04-buyout-lbo/1/');
    await page.locator('[data-section-end]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-section-done]')).toBeVisible();
    await expect(page.locator('[data-step="1"]')).toHaveAttribute('data-state', 'current');
  });

  test('quiz page: four questions to a result', async ({ page }) => {
    await page.goto('module/05-waterfall/quiz/');
    await hydrated(page, '[data-quiz="quiz"]');
    const quiz = page.locator('[data-quiz="quiz"]');
    for (let i = 0; i < 4; i++) {
      await quiz.locator('.qz-opt').first().click();
      await quiz.locator('[data-next]').click();
    }
    await expect(quiz).toHaveAttribute('data-state', 'result');
    await expect(quiz.locator('.qz-score')).toBeVisible();
    // check question on a section page
    await page.goto('module/05-waterfall/1/');
    const check = page.locator('[data-quiz="check"]');
    await check.scrollIntoViewIfNeeded();
    await hydrated(page, '[data-quiz="check"]');
    await check.locator('.qz-opt').first().click();
    await expect(check).toHaveAttribute('data-state', 'answered');
  });

  test('about page: reset works and reports', async ({ page }) => {
    await page.goto('ueber/');
    await hydrated(page, '.rp');
    await page.locator('.rp-open').click();
    await page.locator('.rp-yes').click();
    await expect(page.locator('.rp-status')).not.toBeEmpty();
    await expectNoA11yViolations(page);
  });

  test('labs, atlas and glossary overlay', async ({ page }) => {
    await page.goto('labore/waterfall/');
    await hydrated(page, '[data-lab="waterfall"]');
    await page.goto('gp-atlas/');
    await expect(page.locator('h1')).toBeVisible();
    await page.goto('gp-atlas/quiz/');
    await expect(page.locator('h1')).toBeVisible();
    await page.keyboard.press('g');
    await expect(page.locator('dialog.gloss-overlay')).toBeVisible();
    await page.keyboard.press('Escape');
  });
});
