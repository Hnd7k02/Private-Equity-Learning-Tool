/**
 * Values that follow a control do so without delay (CLAUDE.md, Forward First D-42): in each of
 * the nine labs of the file, a held arrow key on the first slider (seven labs) or the main
 * control (Fondsstruktur: the next step; Risiko-Rendite: a field) changes the lab. After a slider,
 * the shown numbers and labels no longer change from the second frame after the last input; a
 * single click may animate (D-42 of Forward First) but ends within 1.2 s.
 * Phones (390) are left out: there the sliders sit in the bottom sheet, covered by the web tests.
 *
 * Idea and frame rule from Forward First, tests/offline/sliders.spec.ts.
 */
import type { Locator, Page } from '@playwright/test';
import { expect, islandsMounted, test } from './fixtures';

const SLIDER_LABS = [
  'j-kurve',
  'lbo',
  'waterfall',
  'kennzahlen',
  'kapitalstruktur',
  'evergreen',
  'pacing',
];

/** Text after a single click: it may animate (D-42), but it ends within 1.2 s. */
async function settleClick(page: Page, lab: Locator): Promise<[string, string]> {
  await page.waitForTimeout(1200);
  const a = await lab.innerText();
  await page.waitForTimeout(600);
  return [a, await lab.innerText()];
}

/** Text of the lab after two animation frames and again after 600 ms. */
async function settle(page: Page, lab: Locator): Promise<[string, string]> {
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))),
  );
  const a = await lab.innerText();
  await page.waitForTimeout(600);
  const b = await lab.innerText();
  return [a, b];
}

test.describe('labs follow their controls at once', () => {
  // Playwright needs the object pattern for the fixtures argument
  // eslint-disable-next-line no-empty-pattern
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'chromium-390', 'phones: sliders in the bottom sheet');
  });

  for (const id of SLIDER_LABS) {
    test(`${id}: a held arrow key on the first slider`, async ({ page, open }) => {
      await open(`/labore/${id}/`);
      await islandsMounted(page);
      const lab = page.locator('#main .lab-shell').first();
      const slider = lab.locator('input[type="range"]:visible').first();
      await slider.scrollIntoViewIfNeeded();
      await slider.focus();
      const before = await lab.innerText();
      const max = Number(await slider.getAttribute('max'));
      const value = Number(await slider.inputValue());
      // move away from the end the slider sits at, five steps in a row
      const key = value >= max ? 'ArrowLeft' : 'ArrowRight';
      for (let i = 0; i < 5; i++) await page.keyboard.press(key);
      const [a, b] = await settle(page, lab);
      expect(a, 'the lab reacted').not.toBe(before);
      expect(b, 'nothing changes after the second frame').toBe(a);
    });
  }

  test('fondsstruktur: the next step', async ({ page, open }) => {
    await open('/labore/fondsstruktur/');
    await islandsMounted(page);
    const lab = page.locator('#main .lab-shell').first();
    const before = await lab.innerText();
    const next = lab.getByRole('button', { name: /weiter|nächst/i }).first();
    await next.scrollIntoViewIfNeeded();
    await next.click();
    const [a, b] = await settleClick(page, lab);
    expect(a).not.toBe(before);
    expect(b).toBe(a);
  });

  test('risiko-rendite: a field of the map', async ({ page, open }) => {
    await open('/labore/risiko-rendite/');
    await islandsMounted(page);
    const lab = page.locator('#main .lab-shell').first();
    const field = lab.locator('button[data-strategy]:not([aria-pressed="true"])').first();
    await field.scrollIntoViewIfNeeded();
    const before = await lab.innerText();
    await field.click();
    const [a, b] = await settleClick(page, lab);
    expect(a).not.toBe(before);
    expect(b).toBe(a);
  });
});
