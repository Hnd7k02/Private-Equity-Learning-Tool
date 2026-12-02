/**
 * End-to-end tests of the single offline file release/dry-powder.html (Phase O, D-47, D-48).
 *
 * The file is opened over file:// with the network blocked: every browser goes through a proxy
 * that does not exist (127.0.0.1:9), so no http(s) request can leave the machine, and Chromium
 * additionally runs in offline mode. Any request that leaves the file fails the test
 * (tests/offline/fixtures.ts). Run `npm run build:offline` first.
 * No offline emulation or request interception for WebKit: with both enabled, WebKit failed to
 * load the file itself in Forward First's CI.
 *
 * Projects: Chromium 1440 × 900 (work PC, Chrome/Edge) and 390 × 844 (phone-sized window);
 * WebKit as iPad in portrait (820 × 1180) and landscape (1180 × 820), only in CI (WebKit cannot
 * be installed in the Claude sandbox). Locally:
 * `npm run e2e:offline -- --project=chromium-1440 --project=chromium-390`.
 *
 * Adapted from Forward First, playwright.offline.config.ts (Hnd7k02/FX-and-ETD-Learning-File).
 */
import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;
const ipad = devices['iPad Pro 11'];

export default defineConfig({
  testDir: 'tests/offline',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: CI ? 2 : undefined,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: {
    trace: 'retain-on-failure',
    proxy: { server: 'http://127.0.0.1:9' },
  },
  projects: [
    {
      name: 'chromium-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, offline: true },
    },
    {
      name: 'chromium-390',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        offline: true,
      },
    },
    {
      name: 'webkit-ipad-portrait',
      use: { ...ipad, browserName: 'webkit', viewport: { width: 820, height: 1180 } },
    },
    {
      name: 'webkit-ipad-landscape',
      use: { ...ipad, browserName: 'webkit', viewport: { width: 1180, height: 820 } },
    },
  ],
});
