// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import mdx from '@astrojs/mdx';

// No network calls in build or CI: Astro records anonymous telemetry after it has loaded this
// file, so switching it off here covers build, preview, sync, dev and check (DECISIONS D-16).
process.env.ASTRO_TELEMETRY_DISABLED ??= '1';

// GitHub Pages project site: https://hnd7k02.github.io/Private-Equity-Learning-Tool/ (D-08).
// SITE and BASE_PATH override both, e.g. BASE_PATH=/ for a custom domain.
const site = process.env.SITE ?? 'https://hnd7k02.github.io';
const base = process.env.BASE_PATH ?? '/Private-Equity-Learning-Tool';

// Parallel builds (one per agent or worktree) can use their own output and cache folders.
const outDir = process.env.DP_OUT_DIR ?? './dist';
const cacheDir = process.env.DP_CACHE_DIR ?? './node_modules/.astro';

export default defineConfig({
  site,
  base,
  outDir,
  cacheDir,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [preact(), mdx()],
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  // HTML-aware whitespace compression (Astro 7 defaults to JSX rules, which can eat spaces).
  compressHTML: true,
  // CSS for the browsers of the iPad and the work PC (D-49, review I5): without targets, Lightning
  // CSS drops -webkit-backdrop-filter (Safari 17 needs it for the glass) and writes media queries
  // in range syntax (width<=640px), which Safari before 16.4 ignores.
  vite: { build: { cssTarget: ['safari15', 'ios15', 'chrome100', 'edge100'] } },
});
