/**
 * Shared Playwright fixtures: every test fails on console errors and page errors, and
 * `expectNoA11yViolations` runs axe (WCAG 2.2 AA tags) on the current page.
 */
import { test as base, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        if (/Transition was aborted/.test(m.text())) return;
        // the 404 page itself is served with status 404: not an error of the page
        // (WebKit reports it without a location, so the page URL decides)
        const where = m.location().url || page.url();
        if (/404/.test(m.text()) && (where === page.url() || /gibt-es-nicht/.test(where))) return;
        errors.push(m.text());
      });
      page.on('pageerror', (e) => {
        // Chromium aborts a cross-document view transition when a test navigates again at once;
        // that is the browser's own message, not an error of the page.
        if (/Transition was aborted/.test(String(e))) return;
        errors.push(String(e));
      });
      await use(errors);
      expect(errors, 'console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function expectNoA11yViolations(page: Page, include?: string): Promise<void> {
  // The sticky header can cover controls after scrolling; axe would report a false target size.
  await page.evaluate(() => window.scrollTo(0, 0));
  let builder = new AxeBuilder({ page }).withTags([
    'wcag2a',
    'wcag2aa',
    'wcag21a',
    'wcag21aa',
    'wcag22aa',
  ]);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  );
  expect(summary, 'axe violations').toEqual([]);
}

/** No horizontal page scroll (§2: from 390 px). */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(1);
}

/** Sets a range input to a value and fires input/change like a user drag. */
export async function setRange(page: Page, selector: string, value: number): Promise<void> {
  await page.locator(selector).evaluate((el, v) => {
    const input = el as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    setter.call(input, String(v));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

/** Scrolls to an island and waits until Astro has hydrated it (the `ssr` attribute is gone). */
export async function hydrated(page: Page, inner: string): Promise<void> {
  const island = page.locator(`astro-island:has(${inner})`).first();
  await island.scrollIntoViewIfNeeded();
  await expect(island).not.toHaveAttribute('ssr', /.*/);
}
