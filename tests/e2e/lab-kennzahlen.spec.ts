import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';

const LAB = '[data-lab="kennzahlen"]';
const kpi = (id: string) => `${LAB} [data-kpi="${id}"] .kpi-value`;

async function open(page: import('@playwright/test').Page) {
  await page.goto('labore/kennzahlen/');
  await hydrated(page, LAB);
}

async function tab(page: import('@playwright/test').Page, name: string) {
  const b = page.locator(`${LAB} .lab-scenarios`).getByRole('button', { name, exact: true });
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
}

test('Timing: IRR curve with the reference values, slider moves the dot', async ({ page }) => {
  await open(page);
  const chart = page.locator(`${LAB} .lab-chart svg[role="img"]`).first();
  await expect(chart).toHaveAttribute('aria-label', /25\.99/);
  await expect(page.locator(kpi('irr'))).toHaveText('25.99 %');
  await setRange(page, '#kz-years', 7);
  await expect(page.locator(kpi('irr'))).toHaveText('10.41 %');
  await expect(chart).toHaveAttribute('aria-label', /10\.41/);
  // keyboard: one step to the right
  await page.locator('#kz-years').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#kz-years')).toHaveValue('8');
  // the multiple stays, the profit stays
  await expect(page.locator(kpi('multiple'))).toHaveText('2.00×');
  // preset chip
  const preset = page.locator(`${LAB} .lab-controls`).getByRole('button', { name: /3\sJahre/ });
  await preset.click();
  await expect(preset).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(kpi('irr'))).toHaveText('25.99 %');
  await expectNoHorizontalScroll(page);
  await expectNoA11yViolations(page);
});

test('tabs switch the view (aria-pressed) and every tab has its chart', async ({ page }) => {
  await open(page);
  await tab(page, 'DPI · RVPI · TVPI');
  const chart = page.locator(`${LAB} .lab-chart svg[role="img"]`).first();
  await expect(chart).toHaveAttribute('aria-label', /TVPI 1\.46×/);
  await setRange(page, '#kz-year', 12);
  await expect(page.locator(kpi('tvpi'))).toHaveText('1.67×');
  await expect(page.locator(kpi('rvpi'))).toHaveText('0.00×');

  await tab(page, 'PME');
  await expect(chart).toHaveAttribute('aria-label', /1\.192/);
  await expect(page.locator(kpi('pme'))).toHaveText('1.192');
  await setRange(page, '#kz-rate', 0.15);
  await expect(page.locator(kpi('pme'))).toHaveText('0.836');
  const flat = page.locator(`${LAB} .lab-controls`).getByRole('button', { name: /Flacher Index/ });
  await flat.click();
  await expect(flat).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(kpi('pme'))).toHaveText('1.674');
  await page.locator(`${LAB} .kz-details summary`).click();
  await expect(page.locator(`${LAB} .kz-details`)).toContainText('Direct Alpha');

  await tab(page, 'Subscription Line');
  await expect(chart).toHaveAttribute(
    'aria-label',
    /14\.87[\s\S]*17\.48[\s\S]*2\.000×[\s\S]*1\.905×/,
  );
  await expect(page.locator(kpi('irrWith'))).toHaveText('17.48 %');
  await expect(page.locator(kpi('moicWith'))).toHaveText('1.905×');
  await setRange(page, '#kz-delay', 0);
  await expect(page.locator(kpi('irrWith'))).toHaveText('14.87 %');
  await expect(page.locator(kpi('moicWith'))).toHaveText('2.000×');
  await expectNoHorizontalScroll(page);
  await expectNoA11yViolations(page);
});

test('«Werte als Tabelle» opens with the numbers', async ({ page }) => {
  await open(page);
  const details = page.locator(`${LAB}`).locator('details', { hasText: 'Werte als Tabelle' });
  await details.locator('summary').click();
  const table = details.locator('table');
  await expect(table).toBeVisible();
  await expect(table).toContainText('25.99');
  await expect(table).toContainText('10.41');
  await expect(table.locator('th[scope="col"]').first()).toBeVisible();
  await tab(page, 'PME');
  await expect(table).toContainText('1.192');
  await expectNoA11yViolations(page);
});

test('reduced motion: tabs and presets still work, values are final at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await tab(page, 'PME');
  await expect(page.locator(kpi('pme'))).toHaveText('1.192');
  await page
    .locator(`${LAB} .lab-controls`)
    .getByRole('button', { name: /Starker Index/ })
    .click();
  await expect(page.locator(kpi('pme'))).toHaveText('0.952');
  await tab(page, 'DPI · RVPI · TVPI');
  await expect(page.locator(`${LAB} .kz-dpi`).first()).toBeVisible();
  await expectNoHorizontalScroll(page);
});
