/**
 * QA (§5 Fortschritt): a section end marks the section, a quiz with 3 of 4 passes and marks the
 * module done (stepper, learning path, percent), «Weiterlernen» points at the first open
 * section, and the reset on /ueber/ clears everything.
 */
import type { Page } from '@playwright/test';
import { test, expect, expectNoA11yViolations, hydrated } from './fixtures';
import { isPhone } from './device';

const KEY = 'dp-progress-v1';
const SLUG = '02-fondsstruktur';

/** Answers the four graded questions with the given choice per question; returns the correct indices. */
async function runQuiz(page: Page, choose: (i: number, correct: number | null) => number) {
  const quiz = page.locator('[data-quiz="quiz"]');
  const correct: number[] = [];
  for (let i = 0; i < 4; i++) {
    await expect(quiz).toHaveAttribute('data-index', String(i));
    const pick = choose(i, null);
    await quiz.locator(`.qz-opt[data-option="${pick}"]`).click();
    const right = quiz.locator('.qz-opt[data-state="correct"]');
    await expect(right).toHaveCount(1);
    correct.push(Number(await right.getAttribute('data-option')));
    await quiz.locator('[data-next]').click();
  }
  await expect(quiz).toHaveAttribute('data-state', 'result');
  return correct;
}

test.describe('progress', () => {
  test('section end, quiz 3/4, stepper, learning path, percent, continue link, reset', async ({
    page,
  }, info) => {
    test.setTimeout(90_000);
    await page.goto('');
    await page.evaluate((k) => localStorage.removeItem(k), KEY);

    // 1. reading section 1 to its end marks it done
    await page.goto(`module/${SLUG}/1/`);
    await page.locator('[data-section-end]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-section-done]')).toBeVisible();
    const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
    expect(stored.sections).toEqual({ [`${SLUG}/1`]: true });
    // the stepper of the next page shows section 1 as done
    await page.goto(`module/${SLUG}/2/`);
    await expect(page.locator('[data-step="1"]')).toHaveAttribute('data-state', 'done');
    await expect(page.locator('[data-step="2"]')).toHaveAttribute('data-state', 'current');

    // 2. quiz: a first round to learn the answers, then 3 of 4
    await page.goto(`module/${SLUG}/quiz/`);
    await hydrated(page, '[data-quiz="quiz"]');
    const quiz = page.locator('[data-quiz="quiz"]');
    const correct = await runQuiz(page, () => 0);
    await quiz
      .getByRole('button', { name: /nochmal|neu/i })
      .first()
      .click();
    await runQuiz(page, (i) => (i < 3 ? correct[i]! : (correct[i]! + 1) % 3));
    await expect(quiz).toHaveAttribute('data-passed', 'true');
    await expect(quiz.locator('.qz-score')).toHaveAttribute('data-score', '3');
    // focus moved to the result heading (screen readers hear the result)
    await expect(quiz.locator('.qz-title')).toBeFocused();
    await expectNoA11yViolations(page);
    const after = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
    expect(after.quiz[SLUG]).toMatchObject({ best: 3, total: 4, passed: true });
    // the stepper on the quiz page itself learns about the pass at once
    await expect(page.locator('[data-step="quiz"] [data-step-sr]')).not.toBeEmpty();

    // 3. home: module 02 done, percent = (1 section + 1 quiz) / 50 = 4 %
    await page.goto('');
    await hydrated(page, '[data-path]');
    await hydrated(page, '[data-progress-meter]');
    await expect(page.locator('[data-progress-meter]')).toHaveAttribute('data-percent', '4');
    if (!isPhone(info.project.name)) {
      await expect(page.locator('[data-station="1"]')).toHaveClass(/st-done/);
      await expect(page.locator('[data-station="0"]')).toHaveClass(/st-open/);
    } else {
      await expect(page.locator('.lp-row-btn').nth(1)).toContainText(/erledigt/i);
    }
    // 4. «Weiterlernen» points at the first open section: module 01, section 1
    await expect(page.locator('a[data-continue-link]').first()).toHaveAttribute(
      'href',
      /01-landkarte\/1\/$/,
    );

    // 5. reset on the about page clears everything
    await page.goto('ueber/');
    await hydrated(page, '.rp');
    await page.locator('.rp-open').click();
    await page.locator('.rp-yes').click();
    await expect(page.locator('.rp-status')).not.toBeEmpty();
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
    await page.goto('');
    await hydrated(page, '[data-path]');
    await hydrated(page, '[data-progress-meter]');
    await expect(page.locator('[data-progress-meter]')).toHaveAttribute('data-started', 'false');
  });

  test('«Weiterlernen» skips done sections and lands on an open quiz', async ({ page }) => {
    await page.goto('');
    await page.evaluate(
      ([k, v]) => localStorage.setItem(k!, v!),
      [
        KEY,
        JSON.stringify({
          v: 1,
          sections: {
            '01-landkarte/1': true,
            '01-landkarte/2': true,
            '01-landkarte/3': true,
            '01-landkarte/4': true,
          },
          quiz: {},
        }),
      ],
    );
    await page.reload();
    await expect(page.locator('a[data-continue-link]').first()).toHaveAttribute(
      'href',
      /01-landkarte\/quiz\/$/,
    );
    // a failed quiz (2 of 4) keeps the quiz open
    await page.evaluate(
      ([k, v]) => localStorage.setItem(k!, v!),
      [
        KEY,
        JSON.stringify({
          v: 1,
          sections: {
            '01-landkarte/1': true,
            '01-landkarte/2': true,
            '01-landkarte/3': true,
            '01-landkarte/4': true,
          },
          quiz: { '01-landkarte': { best: 2, total: 4, passed: true } },
        }),
      ],
    );
    await page.reload();
    // «passed» in storage is not trusted: 2 of 4 is not a pass
    await expect(page.locator('a[data-continue-link]').first()).toHaveAttribute(
      'href',
      /01-landkarte\/quiz\/$/,
    );
  });

  test('corrupt stored progress does not break any page', async ({ page }) => {
    for (const raw of ['{not json', '{"v":2}', 'null', '{"v":1,"sections":[],"quiz":null}']) {
      await page.goto('');
      await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [KEY, raw]);
      await page.reload();
      await expect(page.locator('[data-resume-title]')).not.toBeEmpty();
      await page.goto(`module/${SLUG}/3/`);
      await expect(page.locator('h1')).toBeVisible();
      await page.goto(`module/${SLUG}/quiz/`);
      await hydrated(page, '[data-quiz="quiz"]');
    }
  });
});
