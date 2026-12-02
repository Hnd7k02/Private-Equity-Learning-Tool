import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
  setRange,
} from './fixtures';
import type { Page } from '@playwright/test';

const LAB = '[data-lab="lbo"]';

/**
 * axe on the whole page, scrolled to the top first: after a click Playwright may leave the
 * first chip row under the sticky site header, which axe's target-size rule counts as covered.
 */
async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

async function open(page: Page): Promise<void> {
  await page.goto('labore/lbo/');
  await hydrated(page, LAB);
}

test.describe('LBO-Labor', () => {
  test('renders the bridge with the base values of the reference', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await expect(lab.locator('.lab-eyebrow')).toHaveText(/^Beispielfirma · EBITDA USD.20.Mio\.$/);
    const chart = lab.locator('.lbo-bridge svg[role="img"]');
    await expect(chart).toHaveAttribute(
      'aria-label',
      /Equity rein 100\.0, Wachstum \+93\.9, Multiple 0\.0, Entschuldung \+40\.0, Equity raus 233\.9/,
    );
    await expect(chart).toHaveAttribute('aria-label', /MOIC 2\.34×/);
    await expect(lab.locator('[data-kpi="moic"] .kpi-value')).toHaveText('2.34×');
    await expect(lab.locator('[data-kpi="irr"] .kpi-value')).toHaveText(/^18\.5.%$/);
    await expect(lab.locator('[data-kpi="ev"] .kpi-value')).toHaveText('293.9');
    await expect(lab.locator('[data-kpi="debt"] .kpi-value')).toHaveText('60.0');
    await expect(lab.getByRole('button', { name: 'Basisfall' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(lab.locator('.lab-warn')).toHaveCount(0);
    await expectNoHorizontalScroll(page);
  });

  test('sliders change the KPIs at once (pointer and keyboard)', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await setRange(page, '#lbo-mout', 8);
    await expect(lab.locator('[data-kpi="moic"] .kpi-value')).toHaveText('1.75×');
    await expect(lab.getByRole('button', { name: 'Multiple −2×' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(lab.locator('[data-bar="multiple"] .lbo-neg')).toHaveCount(1);
    const years = page.locator('#lbo-years');
    await years.focus();
    await page.keyboard.press('ArrowRight');
    await expect(years).toHaveAttribute('aria-valuetext', /^6.Jahre$/);
    await expect(lab.getByRole('button', { name: 'Multiple −2×' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(lab.locator('[data-kpi="irr"] .kpi-value')).not.toHaveText(/^11\.8.%$/);
    await axe(page);
  });

  test('scenarios switch the state, high leverage shows the warning', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    const more = lab.getByRole('button', { name: /Mehr Hebel/ });
    await more.click();
    await expect(more).toHaveAttribute('aria-pressed', 'true');
    // the warning points into the chart at the equity-in bar
    // (on a narrow chart without room for it: a chip above the chart)
    const warn = lab.locator('[data-callout="leverage"], [data-warn="leverage"]');
    await expect(warn).toHaveCount(1);
    await expect(warn).toContainText(/Hebel: ?kleiner Puffer/i);
    await expect(lab.locator('[data-ghost]')).toHaveCount(1);
    await expect(lab.locator('.ghost-key-svg')).toHaveCount(1);
    await expect(lab.locator('[data-kpi="moic"] .kpi-value')).toHaveText('3.08×');
    await expect(lab.locator('.lab-explain')).toContainText('ist der Puffer klein');
    const zero = lab.getByRole('button', { name: 'Nullwachstum' });
    await zero.click();
    await expect(zero).toHaveAttribute('aria-pressed', 'true');
    await expect(warn).toHaveCount(0);
    await expect(lab.locator('[data-kpi="moic"] .kpi-value')).toHaveText('1.40×');
    await axe(page);
  });

  test('bars explain themselves: tooltip with derivation (pointer, keyboard, touch)', async ({
    page,
  }) => {
    await open(page);
    const lab = page.locator(LAB);
    // at base: no ghost, the flat multiple bar has its callout
    await expect(lab.locator('[data-ghost]')).toHaveCount(0);
    await expect(lab.locator('[data-callout="flat"]')).toContainText(
      /kein Beitrag|Multiple-Effekt/,
    );
    const frame = lab.locator('.ct-frame');
    await expect(frame).toHaveAttribute('role', 'group');
    // keyboard: one tab stop, arrows walk the bars, the live region speaks
    await frame.focus();
    await page.keyboard.press('ArrowRight');
    const tip = lab.locator('.ct-tip');
    await expect(tip).toContainText('Equity rein');
    await page.keyboard.press('ArrowRight');
    await expect(tip).toContainText('(29.39 − 20.00) × 10.0× = +93.9');
    await expect(frame.locator('[aria-live="polite"]')).toContainText('+93.9');
    await page.keyboard.press('End');
    await expect(tip).toContainText('Equity raus');
    await expect(tip).toContainText('233.9');
    // the tip never covers the bar it describes
    const bar = await lab.locator('[data-bar="equityOut"] rect').boundingBox();
    const box = await tip.boundingBox();
    expect(bar && box).toBeTruthy();
    const overlap =
      Math.min(bar!.x + bar!.width, box!.x + box!.width) - Math.max(bar!.x, box!.x) > 0 &&
      Math.min(bar!.y + bar!.height, box!.y + box!.height) - Math.max(bar!.y, box!.y) > 0;
    expect(overlap).toBe(false);
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    // tap or click pins the tip of a bar, a second one closes it
    await lab.locator('.ct-hit[data-ct-i="3"]').click();
    await expect(tip).toContainText('Entschuldung');
    await axe(page);
    await lab.locator('.ct-hit[data-ct-i="3"]').click();
    await expect(tip).toHaveCount(0);
  });

  test('toggle «Anteil an der Wertsteigerung» and the wiped-out case', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    const share = lab.getByRole('button', { name: 'Anteil an der Wertsteigerung' });
    await share.click();
    await expect(share).toHaveAttribute('aria-pressed', 'true');
    const chart = lab.locator('.lbo-bridge svg[role="img"]');
    await expect(chart).toHaveAttribute('aria-label', /Anteil an der Wertsteigerung/);
    await expect(chart).toHaveAttribute('aria-label', /Wachstum 70\.1.%/);
    await expect(lab.locator('[data-bar="equityOut"]')).toContainText('100');

    // no value creation: shares are not defined, the chart falls back to USD Mio.
    await setRange(page, '#lbo-g', 0);
    await setRange(page, '#lbo-pay', 0);
    await expect(lab.locator('[data-warn="share"]')).toBeVisible();
    await expect(chart).toHaveAttribute('aria-label', /in USD Mio\./);

    // equity wiped out: the gap the lenders bear
    await setRange(page, '#lbo-min', 14);
    await setRange(page, '#lbo-lev', 7);
    await setRange(page, '#lbo-g', -5);
    await setRange(page, '#lbo-mout', 6);
    await setRange(page, '#lbo-years', 8);
    await expect(lab.locator('[data-warn="wiped"]')).toHaveText('Equity ausgelöscht');
    await expect(lab.locator('[data-kpi="moic"] .kpi-value')).toHaveText('0.00×');
    await expect(chart).toHaveAttribute('aria-label', /Lücke −60\.4/);
    await expect(lab.locator('.lbo-gap')).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    await axe(page);
  });

  test('«Werte als Tabelle» contains the numbers', async ({ page }) => {
    await open(page);
    const lab = page.locator(LAB);
    await lab.locator('summary', { hasText: 'Werte als Tabelle' }).click();
    const tables = lab.locator('table');
    await expect(tables).toHaveCount(2);
    // the open table scrolls inside its frame, the page does not
    await expectNoHorizontalScroll(page);
    await expect(tables.first()).toContainText('293.9');
    await expect(tables.first()).toContainText('233.9');
    await expect(tables.nth(1)).toContainText('+93.9');
    await expect(tables.nth(1)).toContainText(/70\.1.%/);
    await expect(tables.first().locator('th[scope="row"]')).toHaveCount(5);
    await axe(page);
  });

  test('reduced motion: values switch without animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const lab = page.locator(LAB);
    const bar = lab.locator('[data-bar="multiple"] rect');
    await lab.getByRole('button', { name: 'Multiple −2×' }).click();
    await expect(lab.locator('[data-kpi="moic"] .kpi-value')).toHaveText('1.75×');
    // the bar is at its final height in the very next frame
    const h1 = Number(await bar.getAttribute('height'));
    await page.waitForTimeout(150);
    const h2 = Number(await bar.getAttribute('height'));
    expect(h1).toBeGreaterThan(10);
    expect(h2).toBe(h1);
    await expectNoHorizontalScroll(page);
  });
});
