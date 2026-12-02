/**
 * Derivations (<details class="derivation">) open on tap and show their formulas, also in WebKit
 * on the iPhone and the iPad (the offline file's WebKit run could not see Δ in one, Phase O).
 */
import { expect, test } from './fixtures';

test('a derivation opens and shows its formula with Δ', async ({ page }) => {
  await page.goto('module/04-buyout-lbo/2/');
  const derivation = page.locator('main details.derivation').filter({ hasText: 'Δ' }).first();
  const summary = derivation.locator('summary');
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
  await expect(derivation).toHaveAttribute('open', '');
  const formula = derivation.locator('.formula').filter({ hasText: 'Δ' }).first();
  await formula.scrollIntoViewIfNeeded();
  await expect(formula).toBeVisible();
  expect(await formula.innerText()).toContain('Δ');
});
