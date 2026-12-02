import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';

const URL = 'labore/fondsstruktur/';

const lab = (page: Page) => page.locator('[data-lab="fondsstruktur"]');
const chart = (page: Page) => lab(page).locator('svg[role="img"]').first();
const step = (page: Page, id: string) => lab(page).locator(`[data-step="${id}"]`);
const stepCard = (page: Page) => lab(page).locator('[data-card="step"]');
const roleCard = (page: Page) => lab(page).locator('[data-card="role"]');

async function open(page: Page): Promise<void> {
  await page.goto(URL);
  await hydrated(page, '[data-lab="fondsstruktur"]');
}

async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

test.describe('Struktur-Schema', () => {
  test('starts with the commitment of the example LP', async ({ page }) => {
    await open(page);
    await expect(chart(page)).toHaveAttribute(
      'aria-label',
      /Geldfluss 1 von 7: Zusage \(Commitment\) von LPs an Fonds, im Beispielfonds USD\s1’000’000/,
    );
    await expect(step(page, 'zusage')).toHaveAttribute('aria-pressed', 'true');
    await expect(stepCard(page)).toContainText('Schritt 1 von 7');
    await expect(stepCard(page).locator('[data-kpi="amount"]')).toContainText('USD 1’000’000');
    // five nodes as real buttons
    await expect(lab(page).locator('button.sf-node')).toHaveCount(5);
    await expectNoHorizontalScroll(page);
  });

  test('steps through the flows with amounts from the calculation core', async ({ page }) => {
    await open(page);
    await step(page, 'abruf').click();
    await expect(step(page, 'abruf')).toHaveAttribute('aria-pressed', 'true');
    await expect(step(page, 'zusage')).toHaveAttribute('aria-pressed', 'false');
    await expect(chart(page)).toHaveAttribute('aria-label', /Abruf \(Capital Call\).*999’512/);
    await expect(stepCard(page).locator('[data-kpi="amount"]')).toContainText('999’512');

    await stepCard(page).getByRole('button', { name: 'Weiter' }).click();
    await expect(step(page, 'investition')).toHaveAttribute('aria-pressed', 'true');
    await expect(stepCard(page).locator('[data-kpi="amount"]')).toContainText('854’399');
    await expect(lab(page).locator('[data-flow="investition"]')).toHaveClass(/s-active/);
    await expect(lab(page).locator('[data-flow="abruf"]')).toHaveClass(/s-past/);
    await expect(lab(page).locator('[data-flow="carry"]')).toHaveClass(/s-hidden/);

    await step(page, 'fee').click();
    await expect(stepCard(page).locator('[data-kpi="amount"]')).toContainText('160’206');
    await expect(page.getByText(/USD\s160’206 über die Laufzeit/)).toBeVisible();

    await step(page, 'carry').click();
    await expect(stepCard(page).locator('[data-kpi="amount"]')).toContainText('168’435');
    // after the last step «Weiter» shows all flows
    await stepCard(page).getByRole('button', { name: 'Alle zeigen' }).click();
    await expect(lab(page).locator('.sf-all')).toHaveAttribute('aria-pressed', 'true');
    await expect(stepCard(page)).toContainText('Alle sieben Geldflüsse');
    await expect(chart(page)).toHaveAttribute(
      'aria-label',
      /Alle 7 Geldflüsse.*Carry USD\s168’435/,
    );
    await expect(lab(page).locator('.sf-flow.s-active')).toHaveCount(7);
    await expect(lab(page).locator('.sf-pill')).toHaveCount(7);
    await expect(stepCard(page)).toContainText('673’742');
    await axe(page);

    // «Zurück» leaves the overview at the last step
    await stepCard(page).getByRole('button', { name: 'Zurück' }).click();
    await expect(step(page, 'carry')).toHaveAttribute('aria-pressed', 'true');
  });

  test('tapping a node opens its role', async ({ page }) => {
    await open(page);
    await expect(roleCard(page)).toContainText('Tippe auf einen Knoten');
    await lab(page).locator('[data-node="gp"]').click();
    await expect(lab(page).locator('[data-node="gp"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(roleCard(page)).toContainText('General Partner (GP)');
    await expect(roleCard(page)).toContainText(/20\s% über 8\s%/);
    await lab(page).locator('[data-node="manco"]').click();
    await expect(roleCard(page)).toContainText(/2\s% der Zusage.*1\.5\s% des NAV/);
    await roleCard(page).getByRole('button', { name: 'Rolle schliessen' }).click();
    await expect(lab(page).locator('[data-node="manco"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(roleCard(page)).toContainText('Tippe auf einen Knoten');
    await axe(page);
  });

  test('table, clauses and reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await step(page, 'exit').click();
    await expect(stepCard(page).locator('[data-kpi="amount"]')).toContainText('1’856’782');
    // no running dots with reduced motion, the active arrow is still highlighted
    await expect(lab(page).locator('.sf-dots')).toHaveCount(0);
    await expect(lab(page).locator('[data-flow="exit"]')).toHaveClass(/s-active/);

    await page.getByText('Werte als Tabelle').click();
    const table = page.locator('[data-lab="fondsstruktur"] table');
    await expect(table).toBeVisible();
    await expect(table).toContainText('USD 1’673’253');
    await expect(table.locator('th[scope="row"]')).toHaveCount(7);

    const clause = page.locator('details[data-clause="keyPerson"]');
    await clause.locator('summary').click();
    await expect(clause).toContainText('Schlüsselpersonen');
    await expect(page.locator('details[data-clause="laufzeit"] summary')).toContainText(
      /12\sJahre/,
    );
    await expect(page.locator('details.sf-clause')).toHaveCount(8);
    await expectNoHorizontalScroll(page);
    await axe(page);
  });

  test('keyboard: steps and nodes are reachable buttons', async ({ page }) => {
    await open(page);
    await step(page, 'abruf').focus();
    await page.keyboard.press('Enter');
    await expect(step(page, 'abruf')).toHaveAttribute('aria-pressed', 'true');
    await lab(page).locator('[data-node="lps"]').focus();
    await page.keyboard.press('Space');
    await expect(roleCard(page)).toContainText('Limited Partners (LPs)');
  });
});
