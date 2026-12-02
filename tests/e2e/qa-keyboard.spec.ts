/**
 * QA (Fehlerjagd, §14): keyboard only. Skip link, visible focus on every Tab stop, no traps,
 * the atlas side sheet traps focus and releases it on Esc, the «G» overlay and the glossary
 * popover give focus back, learning-path stations move with the arrow keys.
 */
import type { Page } from '@playwright/test';
import { test, expect, expectNoA11yViolations, hydrated } from './fixtures';
import { isPhone } from './device';

interface Stop {
  desc: string;
  ring: boolean;
  inMain: boolean;
}

/** Describes the focused element and whether it shows a focus indicator. */
async function focused(page: Page): Promise<Stop | null> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const cs = getComputedStyle(el);
    const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
    const shadow = cs.boxShadow !== 'none' && cs.boxShadow !== '';
    // a ring drawn by a wrapper (e.g. a card around a stretched link) or a pseudo element
    const host = el.closest('.at-card, .lab-slider, label');
    const hostCs = host ? getComputedStyle(host) : null;
    const hostRing =
      !!hostCs &&
      ((hostCs.outlineStyle !== 'none' && parseFloat(hostCs.outlineWidth) > 0) ||
        hostCs.boxShadow !== 'none');
    // a lab slider (LabSlider.tsx) draws its focus ring on the thumb next to the input
    const thumb = el.matches('.lab-range')
      ? el.parentElement?.querySelector('.lab-slider-thumb')
      : null;
    const thumbCs = thumb ? getComputedStyle(thumb) : null;
    const thumbRing =
      !!thumbCs && thumbCs.outlineStyle !== 'none' && parseFloat(thumbCs.outlineWidth) > 0;
    const label = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40);
    return {
      desc:
        `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${el.className}`.slice(0, 80) +
        ` «${label}»`,
      ring: outline || shadow || hostRing || thumbRing,
      inMain: !!el.closest('main'),
    };
  });
}

/** Tabs through a page and returns every stop; fails on a trap (focus does not move). */
async function tabThrough(page: Page, max: number): Promise<Stop[]> {
  const stops: Stop[] = [];
  let same = 0;
  let prev = '';
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    const s = await focused(page);
    if (!s) break; // left the document: end of the tab order
    const key = await page.evaluate(() => {
      const el = document.activeElement!;
      return [...document.querySelectorAll('*')].indexOf(el).toString();
    });
    same = key === prev ? same + 1 : 0;
    expect(same, `keyboard trap at ${s.desc}`).toBeLessThan(2);
    prev = key;
    stops.push(s);
  }
  return stops;
}

const PAGES = [
  { path: '', name: 'home' },
  { path: 'module/05-waterfall/2/', name: 'module' },
  { path: 'labore/lbo/', name: 'lab' },
  { path: 'gp-atlas/matrix/', name: 'atlas matrix' },
  { path: 'glossar/', name: 'glossary' },
];

test.describe('keyboard only', () => {
  test('skip link is the first stop, visible, and moves focus to main', async ({ page }) => {
    await page.goto('module/03-j-kurve/2/');
    await page.keyboard.press('Tab');
    const skip = page.locator('a.skip-link');
    await expect(skip).toBeFocused();
    const box = await skip.boundingBox();
    expect(box, 'skip link on screen when focused').not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.width).toBeGreaterThan(20);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('#main')).toBeFocused();
    // the next Tab lands inside main, not back in the header
    await page.keyboard.press('Tab');
    const s = await focused(page);
    expect(s?.inMain, `after skip: ${s?.desc}`).toBe(true);
  });

  for (const p of PAGES) {
    test(`${p.name}: every Tab stop shows a focus ring, no trap`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.goto(p.path);
      const stops = await tabThrough(page, 140);
      expect(stops.length, 'tab stops').toBeGreaterThan(5);
      const without = stops.filter((s) => !s.ring).map((s) => s.desc);
      expect(without, 'stops without visible focus').toEqual([]);
    });
  }

  test('«G» opens the glossary overlay, Esc closes it and focus returns', async ({ page }) => {
    await page.goto('module/02-fondsstruktur/1/');
    await page.keyboard.press('Tab'); // skip link
    await page.keyboard.press('Tab'); // first header link
    const before = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120));
    await page.keyboard.press('g');
    const dialog = page.locator('dialog.gloss-overlay');
    await expect(dialog).toBeVisible();
    await expect(page.locator('#gloss-search')).toBeFocused();
    // Tab stays inside the modal dialog
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(
        () => !!document.activeElement?.closest('dialog.gloss-overlay'),
      );
      expect(inside, 'focus stays in the overlay').toBe(true);
    }
    // typing «g» in the search field does not reopen or swallow the letter
    await page.locator('#gloss-search').focus();
    await page.keyboard.type('carry');
    await expect(page.locator('#gloss-search')).toHaveValue('carry');
    await expect(dialog.locator('li').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    const after = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120));
    expect(after, 'focus returns to the element that had it').toBe(before);
    // reopen: the overlay comes back with the search field focused
    await page.keyboard.press('G');
    await expect(dialog).toBeVisible();
    await expect(page.locator('#gloss-search')).toBeFocused();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('«G» does nothing while typing in an input or moving a slider', async ({ page }) => {
    await page.goto('labore/waterfall/');
    await hydrated(page, '[data-lab="waterfall"]');
    await page.locator('[data-lab="waterfall"] input[type="range"]').first().focus();
    await page.keyboard.press('g');
    await expect(page.locator('dialog.gloss-overlay[open]')).toHaveCount(0);
    await page.goto('glossar/');
    await page.locator('#glossary-q').fill('');
    await page.locator('#glossary-q').focus();
    await page.keyboard.type('gp');
    await expect(page.locator('#glossary-q')).toHaveValue('gp');
    await expect(page.locator('dialog.gloss-overlay[open]')).toHaveCount(0);
  });

  test('glossary popover: Enter opens, focus on close, Esc closes, focus returns', async ({
    page,
  }) => {
    await page.goto('module/03-j-kurve/1/');
    const link = page.locator('main a.gloss').first();
    await expect(link).toBeAttached();
    await link.focus();
    await page.keyboard.press('Enter');
    const pop = page.locator('.gloss-pop');
    await expect(pop).toBeVisible();
    await expect(pop).toHaveAttribute('role', 'dialog');
    await expect(pop.locator('.gloss-pop-close')).toBeFocused();
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(pop).toHaveCount(0);
    await expect(link).toBeFocused();
    // the close button closes as well and gives focus back
    await page.keyboard.press('Enter');
    await expect(pop).toBeVisible();
    await page.keyboard.press('Enter'); // focus is on the close button
    await expect(pop).toHaveCount(0);
    await expect(link).toBeFocused();
  });

  test('atlas side sheet traps focus, Esc releases it to the dot', async ({ page }) => {
    await page.goto('gp-atlas/matrix/');
    await hydrated(page, '.at-matrix');
    const dot = page.locator('.at-mx-dot').first();
    await dot.focus();
    await page.keyboard.press('Enter');
    const sheet = page.locator('dialog.at-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('.at-sheet-close')).toBeFocused();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(i % 7 === 6 ? 'Shift+Tab' : 'Tab');
      const inside = await page.evaluate(
        () => !!document.activeElement?.closest('dialog.at-sheet'),
      );
      expect(inside, `focus stays in the sheet (step ${i})`).toBe(true);
    }
    await expectNoA11yViolations(page);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(dot).toBeFocused();
    // Space opens it as well
    await page.keyboard.press(' ');
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dot).toBeFocused();
  });

  test('learning path stations move with arrows, Home and End', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 900, 'curve only from 900 px');
    await page.goto('');
    await hydrated(page, '[data-path]');
    const st = (n: number) => page.locator(`[data-station="${n}"]`);
    await st(0).focus();
    await page.keyboard.press('Enter');
    await expect(st(0)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(st(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(st(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(st(9)).toHaveAttribute('aria-pressed', 'true');
    await expect(st(9)).toBeFocused();
    await page.keyboard.press('ArrowRight'); // stays at the end
    await expect(st(9)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Home');
    await expect(st(0)).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowLeft'); // stays at the start
    await expect(st(0)).toBeFocused();
    // only one station is pressed
    await expect(page.locator('[data-station][aria-pressed="true"]')).toHaveCount(1);
  });

  test('learning path list rows toggle with Enter and Space on phones', async ({ page }, info) => {
    test.skip(!isPhone(info.project.name), 'list only below 900 px');
    await page.goto('');
    await hydrated(page, '[data-path]');
    const row = page.locator('.lp-row-btn').nth(4);
    await row.focus();
    await page.keyboard.press('Enter');
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press(' ');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
  });

  test('Fund-Zeitraffer: year slider with arrows, Home and End', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('');
    const range = page
      .locator('.zr input[type="range"], [data-zeitraffer] input[type="range"]')
      .first();
    await range.scrollIntoViewIfNeeded();
    await hydrated(page, 'input[type="range"]');
    await range.focus();
    await page.keyboard.press('Home');
    const min = await range.getAttribute('min');
    await expect(range).toHaveValue(min ?? '0');
    await page.keyboard.press('End');
    const max = await range.getAttribute('max');
    await expect(range).toHaveValue(max ?? '12');
    await page.keyboard.press('ArrowLeft');
    await expect(range).toHaveValue(String(Number(max) - 1));
  });
});
