import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';

const LAB = '[data-lab="kapitalstruktur"]';
const kpi = (id: string) => `${LAB} [data-kpi="${id}"] .kpi-value`;

async function open(page: import('@playwright/test').Page) {
  await page.goto('labore/kapitalstruktur/');
  await hydrated(page, LAB);
}

test('renders the stack with its numbers; the drop slider eats from the top', async ({ page }) => {
  await open(page);
  const chart = page.locator(`${LAB} .lab-chart svg[role="img"]`);
  await expect(chart).toHaveAttribute('aria-label', /Equity 40\s%.*Mezzanine 20\s%.*Senior 40\s%/);
  await expect(page.locator(kpi('loss-equity'))).toHaveText('0 %');
  await expect(page.locator(kpi('coupon'))).toHaveText('9.00 %');
  await expect(page.locator(kpi('el'))).toHaveText('0.80 %');

  await setRange(page, '#cs-drop', 0.2);
  await expect(page.locator(kpi('loss-equity'))).toHaveText('50 %');
  await expect(page.locator(kpi('loss-mezz'))).toHaveText('0 %');
  await setRange(page, '#cs-drop', 0.5);
  await expect(page.locator(kpi('loss-equity'))).toHaveText('100 %');
  await expect(page.locator(kpi('loss-mezz'))).toHaveText('50 %');
  await expect(page.locator(kpi('loss-senior'))).toHaveText('0 %');
  await expect(chart).toHaveAttribute('aria-label', /Verlust Equity 100\s%, Mezzanine 50\s%/);
  await expect(page.locator(`${LAB} .cs-loss`).first()).toBeVisible();
  // the size sliders: equity is the rest
  await setRange(page, '#cs-senior', 0.5);
  await expect(chart).toHaveAttribute('aria-label', /Equity 30\s%/);
  await expectNoHorizontalScroll(page);
  await expectNoA11yViolations(page);
});

test('scenarios and the unitranche toggle change state', async ({ page }) => {
  await open(page);
  const total = page.locator(`${LAB} .lab-scenarios`).getByRole('button', { name: /Totalschaden/ });
  await total.click();
  await expect(total).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(kpi('loss-senior'))).toHaveText('25 %');
  await expect(page.locator(kpi('loss-mezz'))).toHaveText('100 %');
  const basis = page.locator(`${LAB} .lab-scenarios`).getByRole('button', { name: 'Basis' });
  await expect(basis).toHaveAttribute('aria-pressed', 'false');

  const toggle = page.locator(`${LAB} .cs-toggle`);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(kpi('loss-unitranche'))).toHaveText('50 %');
  await expect(page.locator(kpi('blend'))).toHaveText('10.33 %');
  await expect(page.locator(`${LAB} .lab-chart svg[role="img"]`)).toHaveAttribute(
    'aria-label',
    /Unitranche 60\s%/,
  );

  // coupon calculator and expected loss
  await setRange(page, '#cs-base', 0.04);
  await setRange(page, '#cs-spread', 0.06);
  await toggle.click();
  await expect(page.locator(kpi('coupon'))).toHaveText('10.00 %');
  await setRange(page, '#cs-pd', 0.05);
  await setRange(page, '#cs-lgd', 0.6);
  await expect(page.locator(kpi('el'))).toHaveText('3.00 %');
  await expect(page.locator(`${LAB} .cs-bridge svg`)).toHaveAttribute(
    'aria-label',
    /Kupon 10\.00\s%/,
  );
  await expectNoA11yViolations(page);
});

test('«Werte als Tabelle» opens with the loss per tranche and the yield', async ({ page }) => {
  await open(page);
  await page
    .locator(`${LAB} .lab-scenarios`)
    .getByRole('button', { name: /Schwerer/ })
    .click();
  const details = page.locator(LAB).locator('details', { hasText: 'Werte als Tabelle' });
  await details.locator('summary').click();
  const tables = details.locator('table');
  await expect(tables).toHaveCount(2);
  const sel = tables.first().locator('tr.is-sel');
  await expect(sel).toContainText('50');
  await expect(sel).toContainText('100');
  await expect(tables.nth(1)).toContainText('9.00');
  await expect(tables.nth(1)).toContainText('8.60');
  await expectNoA11yViolations(page);
});

test('reduced motion: scenarios jump to their values', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page
    .locator(`${LAB} .lab-scenarios`)
    .getByRole('button', { name: /Leichter/ })
    .click();
  await expect(page.locator(kpi('loss-equity'))).toHaveText('50 %');
  await page.locator(`${LAB} .cs-toggle`).click();
  await expect(page.locator(kpi('loss-unitranche'))).toHaveText('0 %');
  await expectNoHorizontalScroll(page);
});

test('tranches and yield steps explain themselves; base ghost and cushion callout', async ({
  page,
}) => {
  await open(page);
  const lab = page.locator(LAB);
  await setRange(page, '#cs-drop', 0.5);
  await expect(lab.locator('[data-callout="cushion-equity"]')).toContainText('aufgebraucht');
  const stack = lab.locator('.cs-chart .ct-frame');
  await stack.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const tip = stack.locator('.ct-tip');
  await expect(tip).toContainText('Mezzanine');
  await expect(tip).toContainText('(50 % − 40 %) ÷ 20 % = 50 %');
  await page.keyboard.press('ArrowRight');
  await expect(tip).toContainText('→ 0 %');
  // the yield bridge: derivation with the actual values, ghost once an input leaves the base
  const bridge = lab.locator('.cs-bridge .ct-frame');
  await expect(lab.locator('.cs-bridge [data-ghost]')).toHaveCount(0);
  await bridge.focus();
  await page.keyboard.press('End');
  await expect(bridge.locator('.ct-tip')).toContainText('9.00 % + 0.40 % − 0.80 % = 8.60 %');
  await setRange(page, '#cs-pd', 0.05);
  await expect(lab.locator('.cs-bridge [data-ghost]')).toHaveCount(1);
  await expectNoA11yViolations(page);
});
