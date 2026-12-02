import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';

const URL = 'labore/risiko-rendite/';

const lab = (page: Page) => page.locator('[data-lab="risiko-rendite"]');
const chart = (page: Page) => lab(page).locator('svg[role="img"]').first();
const field = (page: Page, id: string) => lab(page).locator(`[data-strategy="${id}"]`);
const card = (page: Page) => lab(page).locator('[data-card="strategy"]');
const filter = (page: Page, id: string) => lab(page).locator(`[data-family-filter="${id}"]`);

async function open(page: Page): Promise<void> {
  await page.goto(URL);
  await hydrated(page, '[data-lab="risiko-rendite"]');
}

async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

test.describe('Risiko-Rendite-Karte', () => {
  test('shows fourteen strategies on qualitative axes, Buyout selected', async ({ page }) => {
    await open(page);
    await expect(lab(page).locator('button.rr-field')).toHaveCount(14);
    await expect(chart(page)).toHaveAttribute(
      'aria-label',
      /14 Strategien.*Ausgewählt: Buyout, Illiquidität mittel bis hoch, Renditeziel mittel bis hoch/,
    );
    await expect(field(page, 'buyout')).toHaveAttribute('aria-pressed', 'true');
    await expect(lab(page)).toContainText('Einordnung qualitativ · eigene Einschätzung');
    await expect(card(page)).toContainText('Einordnung qualitativ, eigene Einschätzung');
    await expect(card(page).locator('a[data-gp="kkr"]')).toHaveAttribute(
      'href',
      /\/gp-atlas\/kkr\/$/,
    );
    await expectNoHorizontalScroll(page);
  });

  test('tapping a field opens its profile with atlas and module links', async ({ page }) => {
    await open(page);
    await field(page, 'secondaries').click();
    await expect(field(page, 'secondaries')).toHaveAttribute('aria-pressed', 'true');
    await expect(field(page, 'buyout')).toHaveAttribute('aria-pressed', 'false');
    await expect(card(page).locator('h3')).toHaveText('Secondaries');
    await expect(card(page)).toContainText('Continuation Funds');
    await expect(card(page).locator('a[data-gp="partners"]')).toHaveAttribute(
      'href',
      /\/gp-atlas\/partners\/$/,
    );
    await expect(card(page).getByRole('link', { name: /Modul 09/ })).toHaveAttribute(
      'href',
      /\/module\/09-secondaries-evergreen\/1\/$/,
    );
    await expect(chart(page)).toHaveAttribute('aria-label', /Ausgewählt: Secondaries/);

    await field(page, 're-opp').click();
    await expect(card(page).locator('h3')).toHaveText('Real Estate Opportunistic');
    await expect(card(page).getByRole('link', { name: /Modul 07/ })).toHaveAttribute(
      'href',
      /\/module\/07-spektrum\/4\/$/,
    );
    await axe(page);
  });

  test('family filter greys out the other fields and moves the selection', async ({ page }) => {
    await open(page);
    await filter(page, 'infra').click();
    await expect(filter(page, 'infra')).toHaveAttribute('aria-pressed', 'true');
    await expect(lab(page).getByRole('button', { name: 'Alle', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(field(page, 'buyout')).toBeDisabled();
    await expect(field(page, 'infra-valueadd')).toBeEnabled();
    // Buyout is filtered out: the first infrastructure field is selected
    await expect(field(page, 'infra-core')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page).locator('h3')).toHaveText('Infrastruktur Core');
    await expect(card(page).locator('a[data-gp="brookfield"]')).toBeVisible();
    await expect(page.getByText('Der Filter zeigt nur Infrastruktur')).toBeVisible();
    await axe(page);

    await lab(page).getByRole('button', { name: 'Alle', exact: true }).click();
    await expect(field(page, 'buyout')).toBeEnabled();
    await expect(field(page, 'infra-core')).toHaveAttribute('aria-pressed', 'true');
  });

  test('keyboard order follows the families', async ({ page }) => {
    await open(page);
    await field(page, 'buyout').focus();
    await page.keyboard.press('Tab');
    await expect(field(page, 'growth')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(field(page, 'venture')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(field(page, 'credit-senior')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(card(page).locator('h3')).toHaveText('Private Credit Senior');
  });

  test('table and reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await field(page, 'venture').click();
    await expect(card(page).locator('h3')).toHaveText('Venture Capital');
    await page.getByText('Werte als Tabelle').click();
    const table = page.locator('[data-lab="risiko-rendite"] table');
    await expect(table).toBeVisible();
    await expect(table.locator('th[scope="row"]')).toHaveCount(14);
    await expect(table).toContainText('Infrastruktur Core-Plus');
    await expect(table).toContainText('niedrig bis mittel');
    await expectNoHorizontalScroll(page);
    await axe(page);
  });
});
