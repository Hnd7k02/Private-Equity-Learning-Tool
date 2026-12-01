/**
 * End-to-end tests against the built site (`npm run build` first), served by `astro preview`
 * under the same base path as GitHub Pages.
 *
 * Projects: Chromium 390 × 844 with touch and Chromium 1440 × 900 (always), WebKit iPhone
 * 390 × 844 and WebKit iPad 820 × 1180 (CI only; the sandbox has no WebKit).
 * Locally: `npm run e2e -- --project=chromium-390 --project=chromium-1440`.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PW_PORT ?? 4321);
const BASE = (process.env.BASE_PATH ?? '/Private-Equity-Learning-Tool').replace(/\/?$/, '/');
const ORIGIN = `http://localhost:${PORT}`;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `${ORIGIN}${BASE}`,
    trace: CI ? 'retain-on-failure' : 'off',
  },
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    // Astro 7 detaches preview and dev servers by default; Playwright needs them in the foreground.
    env: { ASTRO_PREVIEW_BACKGROUND: '0', ASTRO_DEV_BACKGROUND: '0' },
    url: `${ORIGIN}${BASE}`,
    reuseExistingServer: !CI,
    timeout: 60_000,
  },
  projects: [
    {
      name: 'chromium-390',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true },
    },
    {
      name: 'chromium-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    ...(CI
      ? [
          {
            name: 'webkit-iphone',
            use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } },
          },
          {
            name: 'webkit-ipad',
            use: { ...devices['iPad Pro 11'], viewport: { width: 820, height: 1180 } },
          },
        ]
      : []),
  ],
});
