/**
 * Shared setup for the offline file tests (Phase O, D-48).
 *
 * - `open(route)` loads release/dry-powder.html over file:// with a hash route and waits until
 *   the page is on screen.
 * - Every request that is not file:, data:, blob: or about: fails the test. The network itself
 *   is blocked by the config (dead proxy, Chromium offline mode); no interception, which breaks
 *   file:// in WebKit.
 * - Console errors and uncaught page errors (incl. CSP violations) fail the test.
 * - `packed()` reads the data block of the file (pages, aliases, chrome).
 *
 * Adapted from Forward First, tests/offline/fixtures.ts (Hnd7k02/FX-and-ETD-Learning-File).
 */
import { expect, test as base, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

/** The file under test; DP_OFFLINE_FILE points the tests at another build. */
export const FILE = resolve(process.env.DP_OFFLINE_FILE ?? 'release/dry-powder.html');
export const FILE_URL = pathToFileURL(FILE).href;

const LOCAL = /^(file|data|blob|about):/;

interface Guard {
  requests: string[];
  errors: string[];
}

export const test = base.extend<{
  guard: Guard;
  open: (route?: string) => Promise<void>;
}>({
  guard: [
    async ({ page }, use) => {
      if (!existsSync(FILE)) throw new Error(`${FILE} missing: run npm run build:offline first`);
      const guard: Guard = { requests: [], errors: [] };
      page.on('request', (req) => {
        if (!LOCAL.test(req.url()) && !guard.requests.includes(req.url())) {
          guard.requests.push(req.url());
        }
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') guard.errors.push(msg.text());
      });
      page.on('pageerror', (err) => {
        // Chromium aborts a view transition when a test navigates again at once
        if (/Transition was aborted|transition was skipped/i.test(err.message)) return;
        guard.errors.push(`pageerror: ${err.message}`);
      });
      await use(guard);
      expect(guard.requests, 'network requests').toEqual([]);
      expect(guard.errors, 'console errors').toEqual([]);
    },
    { auto: true },
  ],
  open: async ({ page }, use) => {
    await use(async (route = '') => {
      await page.goto(route ? `${FILE_URL}#${route}` : FILE_URL);
      await page.waitForFunction(() => window.__DP_READY__ === true);
      await page.locator('#main[data-route]').waitFor({ state: 'attached' });
    });
  },
});

export { expect };

declare global {
  interface Window {
    __DP_READY__?: boolean;
    __DP_OFFLINE__?: boolean;
  }
}

export interface Packed {
  built: string;
  version: { number: number; date: string };
  pages: Record<string, { t: string; h: string; f?: string }>;
  aliases: Record<string, string>;
  chrome: { top: string; footer: string; glossary: string };
}
let data: Packed | null = null;

/** The data block of the file (pages, aliases, header and footer markup). */
export function packed(file = FILE): Packed {
  if (data && file === FILE) return data;
  const html = readFileSync(file, 'utf8');
  const m = /<script id="dp-data" type="application\/octet-stream">([^<]+)<\/script>/.exec(html);
  if (!m) throw new Error('data block not found');
  const out = JSON.parse(gunzipSync(Buffer.from(m[1]!.trim(), 'base64')).toString('utf8'));
  if (file === FILE) data = out as Packed;
  return out as Packed;
}

/** Every route packed into the file, e.g. "/", "/module/05-waterfall/3/". */
export function routes(): string[] {
  return Object.keys(packed().pages).sort();
}

/** The route the file currently shows (without the hash sign). */
export async function currentRoute(page: Page): Promise<string> {
  return page.evaluate(() => decodeURIComponent(window.location.hash.slice(1)));
}

export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(1);
}

/** All islands of the page rendered (no empty astro-island). */
export async function islandsMounted(page: Page): Promise<string[]> {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll('#main astro-island')].filter((e) => !e.children.length)
            .length,
      ),
    )
    .toBe(0);
  return page.evaluate(() =>
    [...document.querySelectorAll('#main astro-island')].map(
      (e) => e.getAttribute('data-dp-island') ?? '',
    ),
  );
}

/** axe (WCAG 2.2 AA tags) on the current page, after finite transitions have settled. */
export async function expectNoA11yViolations(page: Page): Promise<void> {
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
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  );
  expect(summary, 'axe violations').toEqual([]);
}
