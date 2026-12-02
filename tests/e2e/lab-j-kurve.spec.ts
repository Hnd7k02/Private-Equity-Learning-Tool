import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';
import type { Page } from '@playwright/test';

const LAB = '[data-lab="j-kurve"]';
const kpi = (page: Page, id: string) => page.locator(`${LAB} [data-kpi="${id}"] .kpi-value`);
const chip = (page: Page, name: string) =>
  page.locator(`${LAB} .lab-scenarios .lab-chip`, { hasText: name });

async function open(page: Page) {
  await page.goto('labore/j-kurve/');
  await hydrated(page, LAB);
}

test.describe('J-Kurven-Labor', () => {
  test('base scenario shows the reference values', async ({ page }) => {
    await open(page);
    const svg = page.locator(`${LAB} .lab-chart svg[role="img"]`);
    await expect(svg).toHaveAttribute('aria-label', /Tiefpunkt in Jahr 4 bei −USD\s796’324/);
    await expect(svg).toHaveAttribute('aria-label', /Break-even Jahr 8/);
    await expect(svg).toHaveAttribute('aria-label', /1\.67×/);
    await expect(svg).toHaveAttribute('aria-label', /10\.9\s%/);
    await expect(kpi(page, 'trough')).toHaveText('−USD 796’324');
    await expect(kpi(page, 'breakeven')).toHaveText('Jahr 8');
    await expect(kpi(page, 'tvpi')).toHaveText('1.67×');
    await expect(kpi(page, 'irr')).toHaveText('10.9 %');
    await expect(kpi(page, 'fees')).toHaveText('USD 160’206');
    await expect(kpi(page, 'carry')).toHaveText('USD 168’435');
    await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'true');
    // the bridge adds up: 2.17× → 1.67×
    const bridge = page.locator(`${LAB} .jc-bridge-rows`);
    await expect(bridge.locator('[data-step="gross"] .jc-bridge-value')).toHaveText('2.17×');
    await expect(bridge.locator('[data-step="net"] .jc-bridge-value')).toHaveText('1.67×');
    await expect(bridge).toHaveAttribute('aria-label', /Gebühren −0\.16×/);
    await expectNoHorizontalScroll(page);
  });

  test('sliders change the KPIs instantly and select a matching scenario', async ({ page }) => {
    await open(page);
    await setRange(page, '#jc-growth', 0.03);
    await expect(kpi(page, 'tvpi')).toHaveText('1.00×');
    await expect(kpi(page, 'carry')).toHaveText('USD 0');
    await expect(chip(page, 'Krise')).toHaveAttribute('aria-pressed', 'true');
    await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator(`${LAB} .lab-explain`)).toContainText('Die Hurdle ist verfehlt');
    // keyboard: 20 steps of 0.1 % take the fee from 2.0 % to 0
    await setRange(page, '#jc-growth', 0.155);
    const fee = page.locator('#jc-fee');
    await fee.focus();
    for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowLeft');
    await expect(kpi(page, 'fees')).toHaveText('USD 0');
    await expect(chip(page, 'Ohne Gebühren')).toHaveAttribute('aria-pressed', 'true');
    await setRange(page, '#jc-life', 15);
    await expect(chip(page, 'Ohne Gebühren')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator(`${LAB} .lab-chart svg`)).toHaveAttribute(
      'aria-label',
      /über 15\sJahre:/,
    );
  });

  test('scenario chips and the gross/net toggle switch the state', async ({ page }) => {
    await open(page);
    await chip(page, 'Schnelle Abrufe').click();
    await expect(chip(page, 'Schnelle Abrufe')).toHaveAttribute('aria-pressed', 'true');
    await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'false');
    await expect(kpi(page, 'trough')).toHaveText('−USD 931’125');
    await expect(page.locator('#jc-first')).toHaveValue('0.45');
    await expect(page.locator(`${LAB} .lab-explain`)).toContainText('tiefer');
    await chip(page, 'Späte Exits').click();
    await expect(kpi(page, 'breakeven')).toHaveText('Jahr 9');
    const gross = page.locator(`${LAB} .lab-seg .lab-chip`, { hasText: 'Brutto' });
    await gross.click();
    await expect(gross).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`${LAB} [data-kpi="trough"] .kpi-label`)).toHaveText(
      'Tiefpunkt brutto',
    );
    await expect(page.locator(`${LAB} .lab-chart svg[role="img"]`)).toHaveAttribute(
      'aria-label',
      /J-Kurve \(Brutto\)/,
    );
    await expectNoA11yViolations(page, LAB);
  });

  test('«Werte als Tabelle» lists every year', async ({ page }) => {
    await open(page);
    await page.locator(`${LAB} .lab-disclosure summary`, { hasText: 'Werte als Tabelle' }).click();
    const table = page.locator(`${LAB} table`);
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(12);
    await expect(table).toContainText('−796’324');
    await expect(table).toContainText('673’742');
    await expect(table).toContainText('132’138');
    await expect(table.locator('th[scope="row"]').first()).toHaveText('Jahr 1');
    await setRange(page, '#jc-life', 9);
    await expect(table.locator('tbody tr')).toHaveCount(9);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page, LAB);
  });

  test('reduced motion: scenarios switch without animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await chip(page, 'Krise').click();
    await expect(kpi(page, 'tvpi')).toHaveText('1.00×', { timeout: 500 });
    await expect(kpi(page, 'breakeven')).toHaveText('Jahr 12');
    await chip(page, 'Basis').click();
    await expect(kpi(page, 'trough')).toHaveText('−USD 796’324', { timeout: 500 });
    await expectNoHorizontalScroll(page);
  });

  test('years explain themselves; the ghost appears only off base', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await expect(lab.locator('[data-ghost]')).toHaveCount(0);
    const frame = lab.locator('.ct-frame');
    await frame.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
    const tip = frame.locator('.ct-tip');
    await expect(tip).toContainText('Jahr 4');
    await expect(tip).toContainText('Abruf');
    // the cumulative flow of year 4 is the trough of the reference
    await expect(tip.locator('.ct-tip-derive')).toContainText(/= −USD.796’324$/);
    await page.keyboard.press('Escape');
    await chip(page, 'Krise').first().click();
    await expect(lab.locator('[data-ghost]')).toHaveCount(1);
    await expectNoA11yViolations(page);
  });
});
