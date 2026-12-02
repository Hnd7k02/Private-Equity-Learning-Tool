import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';
import type { Page } from '@playwright/test';
import { isPhone } from './device';

const FIG = '[data-figure="zeitraffer"]';
/** KPI value as read by screen readers (the odometer strips are aria-hidden). */
const kpi = (page: Page, k: string) => page.locator(`${FIG} [data-kpi="${k}"] dd .sr-only`);
const yearKpi = (page: Page) => kpi(page, 'year');
const play = (page: Page) => page.locator(`${FIG} .zr-play`);

async function open(page: Page) {
  await page.goto('./');
  await hydrated(page, '.zr-play');
  await page.locator(`${FIG} .zr`).scrollIntoViewIfNeeded();
  // the intro draws the fund up to the start year once the card is in view
  await expect(page.locator(`${FIG} .zr`)).toHaveAttribute('data-intro', /done|off/);
}

async function shownYear(page: Page): Promise<number> {
  const txt = (await yearKpi(page).textContent()) ?? '';
  return Number(txt.split('/')[0]!.trim());
}

test.describe('Fund-Zeitraffer on the home page', () => {
  test('renders the chart with the key numbers of the core', async ({ page }) => {
    await open(page);
    const svg = page.locator(`${FIG} svg[role="img"]`);
    await expect(svg).toHaveAttribute('aria-label', /Jahr 4/);
    await expect(svg).toHaveAttribute('aria-label', /796’324/);
    await expect(svg).toHaveAttribute('aria-label', /Break-even in Jahr 8/);
    await expect(svg).toHaveAttribute('aria-label', /1\.67×/);
    await expect(page.locator(FIG)).toContainText('Tiefpunkt J4');
    await expect(page.locator(FIG)).toContainText('Zusage USD 1’000’000');
    await expect(yearKpi(page)).toHaveText('07 / 12');
    await expectNoHorizontalScroll(page);
  });

  test('the slider and the arrow keys change the year', async ({ page }) => {
    await open(page);
    await setRange(page, `${FIG} .zr-range`, 3);
    await expect(yearKpi(page)).toHaveText('03 / 12');
    await expect(kpi(page, 'cum')).toHaveText('−USD 729’206');
    await expect(page.locator(`${FIG} .zr-phase[data-phase="calls"]`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.locator(`${FIG} .zr-range`).focus();
    await page.keyboard.press('ArrowRight');
    await expect(yearKpi(page)).toHaveText('04 / 12');
    await expect(kpi(page, 'cum')).toHaveText('−USD 796’324');
  });

  test('phase buttons jump to their key year', async ({ page }) => {
    await open(page);
    const balance = page.locator(`${FIG} .zr-phase[data-phase="balance"]`);
    await balance.click();
    await expect(balance).toHaveAttribute('aria-pressed', 'true');
    await expect(yearKpi(page)).toHaveText('12 / 12');
    await expect(kpi(page, 'tvpi')).toHaveText('1.67×');
    await expect(page.locator(`${FIG} .zr-phase-title`)).toContainText('Bilanz');
    const trough = page.locator(`${FIG} .zr-phase[data-phase="trough"]`);
    await trough.click();
    await expect(trough).toHaveAttribute('aria-pressed', 'true');
    await expect(balance).toHaveAttribute('aria-pressed', 'false');
    await expect(yearKpi(page)).toHaveText('04 / 12');
    await expect(page.locator(`${FIG} .zr-phase-body`)).toContainText('−USD 796’324');
  });

  test('a tap on a year column jumps to that year', async ({ page }) => {
    await open(page);
    const svg = page.locator(`${FIG} svg[role="img"]`);
    const box = (await svg.boundingBox())!;
    const vbW = Number((await svg.getAttribute('viewBox'))!.split(' ')[2]);
    const narrow = vbW < 560;
    const x0 = narrow ? 38 : 46;
    const x1 = vbW - (narrow ? 10 : 16);
    const xCol2 = x0 + (1.5 / 12) * (x1 - x0);
    await svg.click({ position: { x: (xCol2 * box.width) / vbW, y: box.height / 2 } });
    await expect(yearKpi(page)).toHaveText('02 / 12');
  });

  test('play draws the fund, pause holds it, resume runs to the end', async ({ page }) => {
    test.setTimeout(45_000);
    await open(page);
    await play(page).click();
    await expect(play(page)).toHaveAttribute('data-state', 'playing');
    // a fresh play starts at the commitment, so the year drops below the start year 7
    await expect.poll(() => shownYear(page), { timeout: 3_000 }).toBeLessThan(4);
    await play(page).click();
    await expect(play(page)).toHaveAttribute('data-state', 'paused');
    await expect(play(page)).toContainText('Weiter');
    const held = await shownYear(page);
    await page.waitForTimeout(900);
    expect(await shownYear(page)).toBe(held);
    await play(page).click();
    await expect(play(page)).toHaveAttribute('data-state', 'playing');
    await expect(play(page)).toHaveAttribute('data-state', 'idle', { timeout: 15_000 });
    await expect(yearKpi(page)).toHaveText('12 / 12');
    await expect(play(page)).toContainText('Abspielen');
  });

  test('reduced motion: play jumps straight to the last year', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await play(page).click();
    await expect(yearKpi(page)).toHaveText('12 / 12', { timeout: 1_000 });
    await expect(play(page)).toHaveAttribute('data-state', 'idle');
    await setRange(page, `${FIG} .zr-range`, 5);
    await expect(yearKpi(page)).toHaveText('05 / 12');
  });

  test('formulas and table open; the card stays accessible', async ({ page }) => {
    await open(page);
    await page.locator(`${FIG} .zr-formulas summary`).click();
    await expect(page.locator(`${FIG} .zr-formulas`)).toContainText('offene Zusage');
    await expect(page.locator(`${FIG} .zr-formulas`)).toContainText('Takahashi');
    await page.locator(`${FIG} .zr-table summary`).click();
    const table = page.locator(`${FIG} .zr-table table`);
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(12);
    await expect(table).toContainText('−796’324');
    await expect(table).toContainText('673’742');
    await expect(table).toContainText('10.87 %');
    await expect(table.locator('th[scope="col"]').first()).toHaveText('Jahr');
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page, FIG);
  });
});

test.describe('Fund-Zeitraffer: Phase D craft', () => {
  test('the chart draws itself on first view and lands on the start year', async ({ page }) => {
    await page.goto('./');
    const zr = page.locator(`${FIG} .zr`);
    await hydrated(page, '.zr-play');
    await zr.scrollIntoViewIfNeeded();
    await expect(zr).toHaveAttribute('data-intro', 'done', { timeout: 6_000 });
    await expect(yearKpi(page)).toHaveText('07 / 12');
    await expect(zr.locator('.is-pending')).toHaveCount(0);
    await expect(zr.locator('[data-label="trough"]')).toContainText('Tiefpunkt J4');
  });

  test('reduced motion: no intro, the chart is complete at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await expect(page.locator(`${FIG} .zr`)).toHaveAttribute('data-intro', 'off');
    await expect(yearKpi(page)).toHaveText('07 / 12');
    await expect(page.locator(`${FIG} .zr-plot`)).toHaveCSS('opacity', '1');
  });

  test('labels keep clear of each other and of the scrubber', async ({ page }) => {
    await open(page);
    const box = async (sel: string) => (await page.locator(`${FIG} ${sel}`).boundingBox())!;
    const tr = await box('[data-label="trough"] rect');
    const be = await box('[data-label="break-even"] rect');
    const line = await box('.zr-scrub-line');
    const apart = (a: typeof tr, b: typeof tr) =>
      a.x + a.width <= b.x ||
      b.x + b.width <= a.x ||
      a.y + a.height <= b.y ||
      b.y + b.height <= a.y;
    expect(apart(tr, be), 'trough vs break-even').toBe(true);
    expect(apart(tr, line), 'trough vs scrubber').toBe(true);
    expect(apart(be, line), 'break-even vs scrubber').toBe(true);
  });

  test('hovering a year shows a tooltip with the values of the table', async ({ page }, info) => {
    test.skip(isPhone(info.project.name), 'tooltip needs a mouse');
    await open(page);
    const svg = page.locator(`${FIG} svg[role="img"]`);
    const b = (await svg.boundingBox())!;
    const vbW = Number((await svg.getAttribute('viewBox'))!.split(' ')[2]);
    const x0 = 46;
    const x1 = vbW - 16;
    const col5 = x0 + (4.5 / 12) * (x1 - x0);
    await page.mouse.move(b.x + (col5 * b.width) / vbW, b.y + b.height * 0.6);
    const tip = page.locator(`${FIG} .zr-tip`);
    await expect(tip).toHaveClass(/is-on/);
    await expect(tip).toContainText('J5');
    await expect(tip).toContainText('Tiefpunkt');
    // the same values as row 5 of the table
    const row = page.locator(`${FIG} .zr-table tbody tr`).nth(4);
    const cells = await row.locator('td').allTextContents();
    for (const i of [0, 2, 3])
      expect(await tip.textContent()).toContain(cells[i]!.replace('−', ''));
    expect(await tip.textContent()).toContain(cells[4]!.replace('−', ''));
    expect(await tip.textContent()).toContain(`DPI ${cells[5]}`);
    expect(await tip.textContent()).toContain(`TVPI ${cells[6]}`);
    await page.mouse.move(b.x - 40, b.y - 40);
    await expect(tip).not.toHaveClass(/is-on/);
  });

  test('the year pill is a drag handle', async ({ page }, info) => {
    test.skip(isPhone(info.project.name), 'mouse drag');
    await open(page);
    await expect(page.locator(`${FIG} .zr-handle-hit`)).toHaveCSS('cursor', 'ew-resize');
    const hit = (await page.locator(`${FIG} .zr-handle-hit`).boundingBox())!;
    const svg = page.locator(`${FIG} svg[role="img"]`);
    const b = (await svg.boundingBox())!;
    const vbW = Number((await svg.getAttribute('viewBox'))!.split(' ')[2]);
    const perYear = ((vbW - 62) / 12) * (b.width / vbW);
    const cx = hit.x + hit.width / 2;
    await page.mouse.move(cx, hit.y + 12);
    await page.mouse.down();
    await page.mouse.move(cx - perYear, hit.y + 12, { steps: 6 });
    await page.mouse.move(cx - 3 * perYear, hit.y + 12, { steps: 6 });
    await page.mouse.up();
    await expect(yearKpi(page)).toHaveText('04 / 12');
  });
});
