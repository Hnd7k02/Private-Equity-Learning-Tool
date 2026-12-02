/**
 * `npm run screenshots` – screenshots of the built site (run `npm run build` first).
 *
 *   npm run screenshots                 README set → docs/screenshots/ (deviceScaleFactor 2)
 *   npm run screenshots -- --all        every page at 390, 820, 1180, 1440 → /tmp/dp-shots/ (QA, scale 1)
 *   npm run screenshots -- --all --only=module/05   only paths containing the filter
 *   --out=<dir>  --widths=390,1440  --jpeg[=quality]  options for --all (before/after sets)
 *
 * Serves dist/ (or DP_OUT_DIR) with scripts/serve-dist.mjs on a free port. Uses the Chromium that
 * comes with @playwright/test.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { MODULES } from '../src/data/modules';
import { LABS } from '../src/data/labs';
import gp from '../src/data/gp/gp-atlas.json' with { type: 'json' };

const args = process.argv.slice(2);
const all = args.includes('--all');
const only = args.find((a) => a.startsWith('--only='))?.slice(7);
const outArg = args.find((a) => a.startsWith('--out='))?.slice(6);
const widthsArg = args.find((a) => a.startsWith('--widths='))?.slice(9);
const jpegArg = args.find((a) => a === '--jpeg' || a.startsWith('--jpeg='));
const jpegQuality = jpegArg?.includes('=') ? Number(jpegArg.split('=')[1]) : 70;
const WIDTHS = widthsArg ? widthsArg.split(',').map(Number) : [390, 820, 1180, 1440];
const port = 4490 + Math.floor(Math.random() * 9);
const base = `http://localhost:${port}/Private-Equity-Learning-Tool/`;

const README: Array<{ path: string; name: string; width: number; height: number; full?: boolean }> =
  [
    { path: '', name: 'home-1440', width: 1440, height: 900 },
    { path: '', name: 'home-390', width: 390, height: 844 },
    { path: 'labore/lbo/', name: 'lab-lbo-1440', width: 1440, height: 900 },
    { path: 'labore/waterfall/', name: 'lab-waterfall-1440', width: 1440, height: 900 },
    { path: 'labore/j-kurve/', name: 'lab-j-kurve-390', width: 390, height: 844 },
    { path: 'module/05-waterfall/2/', name: 'module-1440', width: 1440, height: 900 },
    { path: 'gp-atlas/matrix/', name: 'atlas-matrix-1440', width: 1440, height: 900 },
    { path: 'gp-atlas/', name: 'atlas-1440', width: 1440, height: 900 },
  ];

function allPaths(): string[] {
  const p = [
    '',
    'labore/',
    'glossar/',
    'ueber/',
    'gp-atlas/',
    'gp-atlas/matrix/',
    'gp-atlas/heatmap/',
    'gp-atlas/vergleich/',
    'gp-atlas/quiz/',
    'gibt-es-nicht/',
  ];
  for (const l of LABS) p.push(`labore/${l.id}/`);
  for (const m of MODULES)
    for (const s of ['1', '2', '3', '4', 'quiz']) p.push(`module/${m.slug}/${s}/`);
  for (const g of (gp as { gps: Array<{ id: string }> }).gps) p.push(`gp-atlas/${g.id}/`);
  return only ? p.filter((x) => x.includes(only)) : p;
}

async function main(): Promise<void> {
  const server = spawn(process.execPath, ['scripts/serve-dist.mjs', '--port', String(port)], {
    stdio: 'ignore',
    env: process.env,
  });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  );
  try {
    if (!all) {
      const out = join(process.cwd(), 'docs/screenshots');
      mkdirSync(out, { recursive: true });
      for (const s of README) {
        const page = await browser.newPage({
          viewport: { width: s.width, height: s.height },
          deviceScaleFactor: 2,
        });
        await page.goto(base + s.path, { waitUntil: 'networkidle' });
        await page.waitForTimeout(1200);
        await page.screenshot({ path: join(out, `${s.name}.png`), fullPage: !!s.full });
        await page.close();
        console.log(`docs/screenshots/${s.name}.png`);
      }
      return;
    }
    const out = outArg ? join(process.cwd(), outArg) : '/tmp/dp-shots';
    mkdirSync(out, { recursive: true });
    for (const w of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: w, height: w < 500 ? 844 : 900 } });
      for (const p of allPaths()) {
        await page.goto(base + p, { waitUntil: 'networkidle' });
        // scroll through once so client:visible islands hydrate
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(400);
        const stem = (p.replace(/\/$/, '').replace(/\//g, '_') || 'home') + `-${w}`;
        if (jpegArg)
          await page.screenshot({
            path: join(out, `${stem}.jpg`),
            fullPage: true,
            type: 'jpeg',
            quality: jpegQuality,
          });
        else await page.screenshot({ path: join(out, `${stem}.png`), fullPage: true });
      }
      await page.close();
      console.log(`${w}: ${allPaths().length} pages → ${out}`);
    }
  } finally {
    await browser.close();
    server.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
