import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';
import type { Page } from '@playwright/test';

const FIG = '[data-figure="zeitraffer"]';
const yearKpi = (page: Page) => page.locator(`${FIG} [data-kpi="year"] dd`);
const play = (page: Page) => page.locator(`${FIG} .zr-play`);

async function open(page: Page) {
  await page.goto('./');
  await hydrated(page, '.zr-play');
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
    await expect(page.locator(`${FIG} [data-kpi="cum"] dd`)).toHaveText('−USD 729’206');
    await expect(page.locator(`${FIG} .zr-phase[data-phase="calls"]`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.locator(`${FIG} .zr-range`).focus();
    await page.keyboard.press('ArrowRight');
    await expect(yearKpi(page)).toHaveText('04 / 12');
    await expect(page.locator(`${FIG} [data-kpi="cum"] dd`)).toHaveText('−USD 796’324');
  });

  test('phase buttons jump to their key year', async ({ page }) => {
    await open(page);
    const balance = page.locator(`${FIG} .zr-phase[data-phase="balance"]`);
    await balance.click();
    await expect(balance).toHaveAttribute('aria-pressed', 'true');
    await expect(yearKpi(page)).toHaveText('12 / 12');
    await expect(page.locator(`${FIG} [data-kpi="tvpi"] dd`)).toHaveText('1.67×');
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
