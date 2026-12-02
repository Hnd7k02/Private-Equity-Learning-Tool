/**
 * A deep link to a glossary entry opens it and shows its body (English term, example), also in
 * WebKit on the iPhone and the iPad: the entry is opened from script (glossary-page.ts), and the
 * offline file's WebKit run could not see text in entries opened that way (Phase O).
 */
import { expect, test } from './fixtures';

test('a deep link opens its glossary entry with the body visible', async ({ page }) => {
  await page.goto('glossar/#term-hurdle');
  const entry = page.locator('#term-hurdle');
  await expect(entry).toHaveAttribute('open', '');
  await entry.scrollIntoViewIfNeeded();
  await expect(entry.locator('.gl-body .gl-en')).toBeVisible();
});
