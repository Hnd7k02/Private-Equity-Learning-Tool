import { test, expect, expectNoA11yViolations, expectNoHorizontalScroll } from './fixtures';

const PAGES = ['', 'labore/', 'glossar/', 'ueber/', 'gp-atlas/', 'module/01-landkarte/1/'];

for (const path of PAGES) {
  test(`page /${path} renders with disclaimer, no axe violations, no overflow`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.locator('[data-disclaimer]')).toContainText('Nur zu Bildungszwecken');
    await expect(page.locator('h1')).toHaveCount(1);
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);
  });
}

test('404 page has the site chrome', async ({ page }) => {
  await page.goto('gibt-es-nicht/');
  await expect(page.locator('h1')).toContainText('nicht gefunden');
});
