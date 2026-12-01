/**
 * Landkarte figures of module 01 (§8.12): asset-class map, Public vs. Private, market treemap.
 * The figures are tested where a page embeds them: by default the four section pages of module 01
 * (a test is skipped while no page shows its figure). LANDKARTE_PAGES="a/,b/" overrides the list.
 */
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  expectNoHorizontalScroll,
  hydrated,
} from './fixtures';

const PAGES = (
  process.env.LANDKARTE_PAGES ??
  'module/01-landkarte/1/,module/01-landkarte/2/,module/01-landkarte/3/,module/01-landkarte/4/'
)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

/** Opens the first page that shows the figure; false if none does. */
async function openWith(page: Page, figure: string): Promise<boolean> {
  for (const path of PAGES) {
    const res = await page.goto(path);
    if (!res || res.status() >= 400) continue;
    if ((await page.locator(`[data-figure="${figure}"]`).count()) > 0) {
      await hydrated(page, `[data-figure="${figure}"]`);
      return true;
    }
  }
  return false;
}

async function axe(page: Page): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectNoA11yViolations(page);
}

test.describe('Landkarte', () => {
  test('asset-class map: cells open a profile with module links', async ({ page }) => {
    test.skip(!(await openWith(page, 'asset-map')), 'no page embeds the asset-class map yet');
    const map = page.locator('[data-figure="asset-map"]');
    await expect(map.locator('button.lk-cell')).toHaveCount(4);
    await expect(map.locator('[data-cell="pe"]')).toHaveAttribute('aria-pressed', 'true');
    await map.locator('[data-cell="credit"]').click();
    await expect(map.locator('[data-cell="credit"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(map.locator('[data-profile]')).toContainText('Private Credit');
    await expect(map.getByRole('link', { name: /Modul 08, Abschnitt 1/ })).toHaveAttribute(
      'href',
      /\/module\/08-private-credit\/1\/$/,
    );
    // arrow keys move inside the grid
    await map.locator('[data-cell="credit"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(map.locator('[data-cell="real-debt"]')).toBeFocused();
    await expect(map.locator('[data-cell="real-debt"]')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(map.locator('[data-cell="real-equity"]')).toHaveAttribute('aria-pressed', 'true');
    await expectNoHorizontalScroll(page);
    await axe(page);
  });

  test('public vs. private: the toggle flips all seven rows', async ({ page }) => {
    test.skip(!(await openWith(page, 'public-private')), 'no page embeds the toggle card yet');
    const card = page.locator('[data-figure="public-private"]');
    await expect(card.locator('.lk-pp-row')).toHaveCount(7);
    await expect(card).toHaveAttribute('data-side', 'public');
    await expect(card.locator('[data-dim="liquiditaet"] .lk-face.is-public')).toHaveAttribute(
      'aria-hidden',
      'false',
    );
    await card.getByRole('button', { name: /Private/ }).click();
    await expect(card).toHaveAttribute('data-side', 'private');
    await expect(card.locator('[data-dim="bewertung"] .lk-face.is-private')).toHaveAttribute(
      'aria-hidden',
      'false',
    );
    await expect(card.locator('[data-dim="bewertung"] .lk-face.is-private')).toContainText(
      'Bewertungsglättung',
    );
    await expect(card.locator('svg[role="img"]')).toHaveAttribute('aria-label', /ohne Marktdaten/);
    await axe(page);
  });

  test('public vs. private with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    test.skip(!(await openWith(page, 'public-private')), 'no page embeds the toggle card yet');
    const card = page.locator('[data-figure="public-private"]');
    await card.getByRole('button', { name: /Private/ }).click();
    await expect(card.locator('.lk-flip-inner').first()).toHaveClass(/is-instant/);
    await expect(card.locator('[data-dim="kontrolle"] .lk-face.is-private')).toBeVisible();
  });

  test('market treemap: sourced tiles or «Quelle folgt»', async ({ page }) => {
    test.skip(!(await openWith(page, 'market-treemap')), 'no page embeds the treemap yet');
    const tm = page.locator('[data-figure="market-treemap"]');
    if ((await tm.getAttribute('data-empty')) === 'true') {
      await expect(tm).toContainText('Quelle folgt');
      return;
    }
    const tiles = tm.locator('button.lk-tm-tile');
    expect(await tiles.count()).toBeGreaterThan(1);
    await expect(tm.locator('[role="group"]')).toHaveAttribute('aria-label', /Stand/);
    await expect(tm.locator('a.lk-src').first()).toHaveAttribute('href', /\/ueber\/#src-/);
    await tiles.first().click();
    await expect(tiles.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(tm.locator('.lk-tm-detail')).toContainText('des Totals');
    await tm.getByText('Werte als Tabelle').click();
    await expect(tm.locator('table')).toBeVisible();
    await expect(tm.locator('table')).toContainText('Mrd.');
    await expectNoHorizontalScroll(page);
    await axe(page);
  });
});
