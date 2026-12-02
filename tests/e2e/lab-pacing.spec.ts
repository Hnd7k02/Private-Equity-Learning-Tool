import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';

const URL = 'labore/pacing/';

const lab = (page: Page) => page.locator('[data-lab="pacing"]');
const kpi = (page: Page, id: string) => lab(page).locator(`[data-kpi="${id}"] .kpi-value`);
const chip = (page: Page, name: string) =>
  lab(page).getByRole('button', { name, exact: true }).first();
const chart = (page: Page) => lab(page).locator('svg[role="img"]').first();

async function open(page: Page): Promise<void> {
  await page.goto(URL);
  await hydrated(page, '[data-lab="pacing"]');
}

/** axe from the top of the page: the sticky header must not cover the lab head while scrolled. */
async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

test('renders the plan of the basis case with the key numbers', async ({ page }) => {
  await open(page);
  await expect(chart(page)).toHaveAttribute(
    'aria-label',
    /Zusage USD\s4\.0\sMio\. pro Jahr.*Spitzenquote 16\.8\s% in Jahr 8, Ziel 15\.0\s%/,
  );
  await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'true');
  await expect(kpi(page, 'peak')).toHaveText(/16\.8\s%/);
  await expect(kpi(page, 'last')).toHaveText(/14\.3\s%/);
  await expect(kpi(page, 'commit')).toHaveText('4.0');
  await expect(kpi(page, 'unfunded')).toHaveText('7.0');
  await expectNoHorizontalScroll(page);
  await axe(page);
});

test('sliders follow at once; the portfolio size scales amounts, not the share', async ({
  page,
}) => {
  await open(page);
  const commit = lab(page).getByRole('slider', { name: 'Jährliche Zusage' });
  await commit.focus();
  await page.keyboard.press('ArrowRight');
  await expect(kpi(page, 'commit')).toHaveText('4.1');
  await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'false');

  const pfId = await lab(page).getByRole('slider', { name: 'Portfoliogrösse' }).getAttribute('id');
  await setRange(page, `[id="${pfId}"]`, 200_000_000);
  await expect(kpi(page, 'commit')).toHaveText('8.2');
  await expect(chart(page)).toHaveAttribute('aria-label', /Zusage USD\s8\.2\sMio\./);
});

test('«Zusage für Zielquote berechnen» hits the target', async ({ page }) => {
  await open(page);
  await lab(page).getByRole('button', { name: 'Zusage für Zielquote berechnen' }).click();
  await expect(kpi(page, 'peak')).toHaveText(/15\.0\s%/);
  await expect(lab(page).locator('.pc-solve-msg')).toContainText('Gerechnet ohne Börsenkorrektur');
  await expect(kpi(page, 'commit')).toHaveText('3.5');
  await axe(page);
});

test('scenarios: overcommitment and market correction (denominator effect)', async ({ page }) => {
  await open(page);
  await chip(page, 'Zu viel zugesagt').click();
  await expect(chip(page, 'Zu viel zugesagt')).toHaveAttribute('aria-pressed', 'true');
  await expect(kpi(page, 'commit')).toHaveText('8.0');
  await expect(kpi(page, 'peak')).toHaveText(/31\.8\s%/);

  await chip(page, 'Börsenkorrektur').click();
  await expect(chip(page, 'Börsenkorrektur')).toHaveAttribute('aria-pressed', 'true');
  await expect(chip(page, 'Zu viel zugesagt')).toHaveAttribute('aria-pressed', 'false');
  const toggle = lab(page).getByRole('button', { name: /^Börsenkorrektur\s−20\s%$/ });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(lab(page).getByRole('slider', { name: 'Jahr der Korrektur' })).toBeEnabled();
  await expect(chart(page)).toHaveAttribute(
    'aria-label',
    /Börsenkorrektur −20\s% in Jahr 6: Die Quote springt um \+\d+\.\d\sPp\./,
  );
  await expect(kpi(page, 'peak')).toHaveText(/20\.2\s%/);

  // switching the correction off brings the basis back
  await toggle.click();
  await expect(chip(page, 'Basis')).toHaveAttribute('aria-pressed', 'true');
  await expect(lab(page).getByRole('slider', { name: 'Jahr der Korrektur' })).toBeDisabled();
  await axe(page);
});

test('pointer over the chart shows the year read-out', async ({ page }) => {
  await open(page);
  const svg = chart(page);
  const box = (await svg.boundingBox())!;
  await svg.hover({ position: { x: box.width * 0.62, y: box.height * 0.3 } });
  // the shared chart tip (chart kit): year, values and «Quote = NAV ÷ Portfolio»
  const tip = lab(page).locator('.ct-tip');
  await expect(tip).toBeVisible();
  await expect(tip.locator('.ct-tip-title')).toHaveText(/^Jahr \d+ · USD Mio\.$/);
  await expect(tip).toContainText('Quote');
  await expect(tip.locator('.ct-tip-derive')).toContainText('÷');
  await expect(lab(page).locator('.pc-tip-line')).toHaveCount(1);
  await page.mouse.move(1, 1);
  await expect(tip).toHaveCount(0);
  // keyboard: the chart is one tab stop, arrows walk the years
  await lab(page).locator('.ct-frame').focus();
  await page.keyboard.press('End');
  await expect(tip.locator('.ct-tip-title')).toHaveText(/^Jahr 12 · USD Mio\.$/);
  // off base, the base NAV shows as a dashed silhouette
  await expect(lab(page).locator('[data-ghost]')).toHaveCount(0);
  await lab(page).getByRole('button', { name: 'Zu viel zugesagt' }).click();
  await expect(lab(page).locator('[data-ghost]')).toHaveCount(1);
});

test('«Werte als Tabelle» lists all years', async ({ page }) => {
  await open(page);
  await lab(page).locator('summary', { hasText: 'Werte als Tabelle' }).click();
  const table = lab(page).locator('table');
  await expect(table).toBeVisible();
  await expect(table.locator('tbody tr')).toHaveCount(12);
  await expect(table.locator('tbody tr').nth(7)).toContainText('Jahr 8');
  await expect(table.locator('tbody tr').nth(7)).toContainText(/16\.82\s%/);
  await expect(table.locator('tbody tr').nth(11)).toContainText(/USD\s29\.0\sMio\./);
  await axe(page);
});

test('reduced motion: scenario changes land at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await chip(page, 'Zu vorsichtig').click();
  await expect(kpi(page, 'commit')).toHaveText('2.0', { timeout: 1000 });
  await expect(kpi(page, 'peak')).toHaveText(/8\.7\s%/, { timeout: 1000 });
  await expectNoHorizontalScroll(page);
});
