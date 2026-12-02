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
      // Documents answered with 404 (the 404 page itself): their status is not an error of the page.
      const notFoundDocs = new Set<string>();
      let lastDocWas404 = false;
      page.on('response', (r) => {
        if (r.request().resourceType() !== 'document') return;
        lastDocWas404 = r.status() === 404;
        if (lastDocWas404) notFoundDocs.add(r.url());
      });
      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        if (/Transition was aborted/.test(m.text())) return;
        if (/404/.test(m.text())) {
          // WebKit reports it without a location (and can report it twice), so the last
          // document response decides; Chromium gives the document URL.
          const where = m.location().url;
          if (where ? notFoundDocs.has(where) || where === page.url() : lastDocWas404) return;
        }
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
  // Two frames after the jump let an intersection observer react to the new position.
  const toTop = async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))),
    );
  };
  await toTop();
  // The Fund-Zeitraffer draws itself once it comes into view (JS-driven, 1.2–3 s) and switches its
  // phase buttons on the way; each switch starts a colour fade. A running intro is waited for (at
  // most 4 s), so axe never sees a half fade; then back to the top, as the page may have moved
  // meanwhile (e.g. a learning-path row scrolling itself into view).
  const running = () => !!document.querySelector('[data-intro="running"]');
  if (await page.evaluate(running)) {
    await page
      .waitForFunction(() => !document.querySelector('[data-intro="running"]'), null, {
        timeout: 4000,
      })
      .catch(() => undefined);
    await toTop();
  }
  // Let finite transitions settle first: a colour caught mid-fade is not the real contrast
  // (slow WebKit runs hit this). Endless animations are skipped; capped at 1.5 s.
  await page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((a) => Number.isFinite(Number(a.effect?.getComputedTiming().endTime)))
          .map((a) => a.finished.catch(() => undefined)),
      ),
      new Promise((r) => setTimeout(r, 1500)),
    ]),
  );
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
