import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';

const URL = 'labore/evergreen/';

const lab = (page: Page) => page.locator('[data-lab="evergreen"]');
const kpi = (page: Page, id: string) => lab(page).locator(`[data-kpi="${id}"] .kpi-value`);
const chip = (page: Page, name: string) =>
  lab(page).getByRole('button', { name, exact: true }).first();

async function open(page: Page): Promise<void> {
  await page.goto(URL);
  await hydrated(page, '[data-lab="evergreen"]');
}

/** axe from the top of the page: the sticky header must not cover the lab head while scrolled. */
async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

async function sliderId(page: Page, name: string): Promise<string> {
  const id = await lab(page).getByRole('slider', { name }).getAttribute('id');
  expect(id).toBeTruthy();
  return `[id="${id}"]`;
}

test.describe('Gate-Simulator', () => {
  test('renders the chart with the key numbers of the basis case', async ({ page }) => {
    await open(page);
    const chart = lab(page).locator('svg[role="img"]').first();
    await expect(chart).toHaveAttribute(
      'aria-label',
      /Q1: beantragt 12\.0\s%, ausbezahlt 5\.0\s%, Quote 41\.7\s%, Warteschlange 7\.0\s%/,
    );
    await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'true');
    await expect(chip(page, 'Gate-Simulator')).toHaveAttribute('aria-pressed', 'true');
    await expect(kpi(page, 'fill')).toHaveText(/41\.7\s%/);
    await expect(kpi(page, 'queue')).toHaveText(/47\.1\s%/);
    await expectNoHorizontalScroll(page);
  });

  test('sliders change the KPIs and the chart without delay', async ({ page }) => {
    await open(page);
    await setRange(page, await sliderId(page, 'Rücknahmeanträge pro Quartal'), 0.03);
    await expect(kpi(page, 'fill')).toHaveText(/100\.0\s%/);
    await expect(kpi(page, 'queue')).toHaveText(/0\.0\s%/);
    await expect(chip(page, 'Ruhig')).toHaveAttribute('aria-pressed', 'true');

    // keyboard: the gate slider moves with the arrow keys
    const gateSlider = lab(page).getByRole('slider', { name: 'Gate pro Quartal' });
    await gateSlider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(gateSlider).toHaveAttribute('aria-valuetext', /5\.5\s%/);
    await expect(chip(page, 'Ruhig')).toHaveAttribute('aria-pressed', 'false');
    await axe(page);
  });

  test('scenario chips switch the state: wave and no gate', async ({ page }) => {
    await open(page);
    await chip(page, 'Rücknahmewelle').click();
    await expect(chip(page, 'Rücknahmewelle')).toHaveAttribute('aria-pressed', 'true');
    await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'false');
    await expect(chip(page, 'Welle')).toHaveAttribute('aria-pressed', 'true');
    await expect(lab(page).getByRole('slider', { name: /Anträge in der Welle/ })).toBeVisible();
    await expect(kpi(page, 'queue')).toHaveText(/20\.5\s%/);

    await chip(page, 'Ohne Gate').click();
    await expect(chip(page, 'Ohne Gate')).toHaveAttribute('aria-pressed', 'true');
    await expect(lab(page).getByRole('slider', { name: 'Gate pro Quartal' })).toBeDisabled();
    await expect(kpi(page, 'queue')).toHaveText(/0\.0\s%/);
    await expect(lab(page).locator('svg[role="img"]').first()).toHaveAttribute(
      'aria-label',
      /Warteschlange am Ende 0\.0\s%/,
    );
    await axe(page);
  });

  test('«Werte als Tabelle» lists every quarter', async ({ page }) => {
    await open(page);
    await lab(page).locator('summary', { hasText: 'Werte als Tabelle' }).click();
    const table = lab(page).locator('table');
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(8);
    const q1 = table.locator('tbody tr').first();
    await expect(q1).toContainText('Q1');
    await expect(q1).toContainText(/41\.67\s%/);
    await expect(q1).toContainText(/5\.00\s%/);
    await expect(q1).toContainText(/7\.00\s%/);
    await axe(page);
  });

  test('reduced motion: scenario changes land at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await chip(page, 'Ruhig').click();
    await expect(kpi(page, 'fill')).toHaveText(/100\.0\s%/, { timeout: 1000 });
    await expect(kpi(page, 'queue')).toHaveText(/0\.0\s%/, { timeout: 1000 });
  });
});

test.describe('Secondary-Rechner', () => {
  test('reference values and the comparison at NAV', async ({ page }) => {
    await open(page);
    await chip(page, 'Secondary-Rechner').click();
    await expect(chip(page, 'Secondary-Rechner')).toHaveAttribute('aria-pressed', 'true');
    await expect(chip(page, 'Referenz')).toHaveAttribute('aria-pressed', 'true');
    await expect(kpi(page, 'moic')).toHaveText('1.482×');
    await expect(kpi(page, 'irr')).toHaveText(/14\.01\s%/);
    await expect(kpi(page, 'irrPar')).toHaveText(/8\.00\s%/);
    const charts = lab(page).locator('svg[role="img"]');
    await expect(charts).toHaveCount(2);
    await expect(charts.first()).toHaveAttribute('aria-label', /MOIC 1\.482×, IRR 14\.01\s%/);
    await expect(charts.first()).toHaveAttribute('aria-label', /IRR 8\.00\s%/);
    await expectNoHorizontalScroll(page);
    await axe(page);
  });

  test('price slider and scenarios change MOIC and IRR', async ({ page }) => {
    await open(page);
    await chip(page, 'Secondary-Rechner').click();
    const price = lab(page).getByRole('slider', { name: 'Kaufpreis in % des NAV' });
    await setRange(page, await sliderId(page, 'Kaufpreis in % des NAV'), 1);
    await expect(price).toHaveAttribute('aria-valuetext', /100\s%/);
    await expect(kpi(page, 'irr')).toHaveText(/8\.00\s%/);
    await expect(kpi(page, 'gap')).toHaveText(/0\.0\sPp\./);
    await chip(page, 'Prämie').click();
    await expect(chip(page, 'Prämie')).toHaveAttribute('aria-pressed', 'true');
    await expect(kpi(page, 'moic')).toHaveText('1.200×');
    await chip(page, 'Lange Haltedauer').click();
    await expect(lab(page).getByRole('slider', { name: 'Haltedauer' })).toHaveAttribute(
      'aria-valuetext',
      /8\sJahre/,
    );
    await lab(page).locator('summary', { hasText: 'Werte als Tabelle' }).click();
    const table = lab(page).locator('table');
    await expect(table.locator('tbody tr')).toHaveCount(8);
    await expect(table.locator('tbody tr').nth(2)).toContainText(/14\.01\s%/);
    await axe(page);
  });
});

test.describe('Evergreen gate: tooltips, ghost and callout', () => {
  test('quarters explain themselves; base ghost and the reserve callout', async ({ page }) => {
    await open(page);
    await expect(lab(page).locator('[data-ghost]')).toHaveCount(0);
    await chip(page, 'Rücknahmewelle').click();
    await expect(lab(page).locator('[data-ghost]')).toHaveCount(1);
    await expect(lab(page).locator('[data-callout="sale"]')).toContainText(/Reserve leer: ?ab Q3/);
    const frame = lab(page).locator('.ct-frame');
    await frame.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const tip = frame.locator('.ct-tip');
    await expect(tip).toContainText('Q3');
    await expect(tip).toContainText(/= 33\.0.% beantragt/);
    await expect(tip).toContainText(/Quote 14.%/);
    await axe(page);
  });
});
