import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';
import type { Page } from '@playwright/test';

const LAB = '[data-lab="waterfall"]';

/**
 * axe on the whole page, scrolled to the top first: after a click Playwright may leave the
 * first chip row under the sticky site header, which axe's target-size rule counts as covered.
 */
async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

async function open(page: Page): Promise<void> {
  await page.goto('labore/waterfall/');
  await hydrated(page, LAB);
}

test.describe('Waterfall-Rechner', () => {
  test('renders the cascade with the base values of the reference', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await expect(lab.locator('.lab-eyebrow')).toContainText('European Waterfall');
    const chart = lab.locator('.wf-cascade svg[role="img"]');
    await expect(chart).toHaveAttribute('aria-label', /USD\s2’000’000 Erlös/);
    await expect(chart).toHaveAttribute(
      'aria-label',
      /LP total USD\s1’800’000, GP-Carry USD\s200’000/,
    );
    await expect(chart).toHaveAttribute('aria-label', /Hurdle erreicht/);
    await expect(lab.locator('[data-kpi="lp"] .kpi-value')).toHaveText('USD 1’800’000');
    await expect(lab.locator('[data-kpi="gp"] .kpi-value')).toHaveText('USD 200’000');
    await expect(lab.locator('[data-status="met"]')).toHaveText('Hurdle erreicht');
    await expect(lab.getByRole('button', { name: 'Basis', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // four tiers, the GP gets the catch-up
    await expect(lab.locator('.wf-cascade')).toContainText('GP USD 117’332');
    await expectNoHorizontalScroll(page);
  });

  test('sliders change the result at once (pointer and keyboard)', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await setRange(page, '#wf-moic', 3);
    await expect(lab.locator('[data-kpi="lp"] .kpi-value')).toHaveText('USD 2’600’000');
    await expect(lab.getByRole('button', { name: /Home-Run/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const carry = page.locator('#wf-carry');
    await carry.focus();
    await page.keyboard.press('ArrowRight');
    await expect(carry).toHaveAttribute('aria-valuetext', /^21.%$/);
    await expect(lab.getByRole('button', { name: /Home-Run/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(lab.locator('[data-kpi="gp"] .kpi-value')).toHaveText('USD 420’000');
    await axe(page);
  });

  test('scenarios and the catch-up choice switch the state', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    const miss = lab.getByRole('button', { name: /Hurdle verfehlt/ });
    await miss.click();
    await expect(miss).toHaveAttribute('aria-pressed', 'true');
    await expect(lab.locator('[data-status="miss"]')).toHaveText('Hurdle verfehlt: kein Carry');
    await expect(lab.locator('[data-kpi="gp"] .kpi-value')).toHaveText('USD 0');
    await expect(lab.locator('.lab-explain')).toContainText('Die Hurdle ist verfehlt');

    await lab.getByRole('button', { name: 'Basis', exact: true }).click();
    await lab
      .getByRole('group', { name: 'Catch-up' })
      .getByRole('button', { name: /^0.%$/ })
      .click();
    await expect(lab.getByRole('button', { name: 'Ohne Catch-up' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(lab.locator('[data-kpi="gp"] .kpi-value')).toHaveText('USD 106’134');
    await expect(lab.locator('.wf-cascade')).toContainText('kein Catch-up');
    await axe(page);
  });

  test('European / American shows the clawback', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    const timeline = lab.locator('.wf-timeline svg[role="img"]');
    await expect(timeline).toHaveAttribute('aria-label', /European Waterfall/);
    await expect(timeline).toHaveAttribute('aria-label', /Carry USD\s60’000 erst in Jahr 5/);
    const american = lab.getByRole('button', { name: 'American', exact: true });
    await american.click();
    await expect(american).toHaveAttribute('aria-pressed', 'true');
    await expect(timeline).toHaveAttribute(
      'aria-label',
      /Carry USD\s100’000 in Jahr 2, Clawback USD\s40’000 in Jahr 5, Carry netto USD\s60’000/,
    );
    await expect(lab.locator('[data-kpi="two-early"] .kpi-value')).toHaveText('USD 100’000');
    await expect(lab.locator('[data-kpi="two-claw"] .kpi-value')).toHaveText('−USD 40’000');
    await expect(lab.locator('[data-kpi="two-net"] .kpi-value')).toHaveText('USD 60’000');
    await expect(lab.locator('.wf-two-text')).toContainText('Clawback-Klausel holt USD 40’000');
    await axe(page);
  });

  test('«Werte als Tabelle» lists both examples', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await lab.locator('summary', { hasText: 'Werte als Tabelle' }).click();
    const tables = lab.locator('table');
    await expect(tables).toHaveCount(2);
    // the open table scrolls inside its frame, the page does not
    await expectNoHorizontalScroll(page);
    await expect(tables.first()).toContainText('USD 469’328');
    await expect(tables.first()).toContainText('USD 330’672');
    await expect(tables.first().locator('th[scope="col"]')).toHaveCount(5);
    await expect(tables.nth(1)).toContainText('−USD 40’000');
    await expect(tables.nth(1)).toContainText('USD 240’000');
    await axe(page);
  });

  test('reduced motion: no fill animation, values still switch', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const lab = page.locator(LAB);
    await lab.getByRole('button', { name: /Home-Run/ }).click();
    await expect(lab.locator('[data-kpi="lp"] .kpi-value')).toHaveText('USD 2’600’000');
    await expect(lab.locator('.wf-anim')).toHaveCount(0);
    await lab.getByRole('button', { name: 'American', exact: true }).click();
    await expect(lab.locator('[data-kpi="two-claw"] .kpi-value')).toHaveText('−USD 40’000');
    await expectNoHorizontalScroll(page);
  });

  test('tiers explain themselves; base ghost and the missed-hurdle callout', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await expect(lab.locator('.wf-cascade [data-ghost]')).toHaveCount(0);
    await lab.getByRole('button', { name: /Hurdle verfehlt/ }).click();
    await expect(lab.locator('.wf-cascade [data-ghost]')).toHaveCount(1);
    await expect(lab.locator('[data-callout="miss"]')).toContainText(/kein ?Catch-up/);
    const frame = lab.locator('.wf-cascade .ct-frame');
    await frame.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const tip = frame.locator('.ct-tip');
    await expect(tip).toContainText('Hurdle');
    await expect(tip).toContainText('USD 1’000’000 × (1.08^5 − 1) = USD 469’328');
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    await axe(page);
  });

  test('a page can set a scenario with the dp:lab-preset event', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await lab.evaluate((el) =>
      el.dispatchEvent(new CustomEvent('dp:lab-preset', { detail: { scenario: 'homerun' } })),
    );
    await expect(lab.getByRole('button', { name: /Home-Run/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await lab.evaluate((el) =>
      el.dispatchEvent(new CustomEvent('dp:lab-preset', { detail: { scenario: 'nope' } })),
    );
    await expect(lab.getByRole('button', { name: /Home-Run/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
