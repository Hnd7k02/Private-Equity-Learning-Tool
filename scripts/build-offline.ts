/**
 * Builds release/dry-powder.html: ONE self-contained file for the work PC (Chrome/Edge over
 * file://) and the iPad Files app (WebKit). Phase O, DECISIONS D-47 and D-48.
 *
 * Input: the static Astro build in dist/ (run `astro build` first; `npm run build:offline` does
 * both). Output: release/dry-powder.html and the byte-identical copy release/dry-powder-v<n>.html:
 * - all pages as one gzip + base64 data block, unpacked at runtime (fflate),
 * - all CSS inline, fonts as woff2 data URIs (the nine subsets the website loads),
 * - one IIFE script (esbuild) with Preact, every island, the page scripts and the hash router,
 * - a Content-Security-Policy that allows no network request at all,
 * - a small start-diagnostics script (src/offline/diagnose.ts).
 * No external files, no network. Fails above MAX_BYTES, warns above TARGET_BYTES.
 *
 * Transport hardening (D-41 of Forward First, D-48 here): the file travels by e-mail. The whole
 * file is plain ASCII (0x0A, 0x20…0x7E), every escape in the scripts is rewritten into a form that
 * arrived intact in the mail test (scripts/lib/transport.ts), the CSP allows inline scripts
 * instead of a hash, and the build fails if anything unsafe is left (scripts/lib/filecheck.ts).
 *
 * Adapted from Forward First, scripts/build-offline.ts (Hnd7k02/FX-and-ETD-Learning-File, D-40,
 * D-41). Dry Powder differences: one language, the GitHub Pages base path in every link, the
 * <main> element, islands in several folders, the glossary configuration block in the chrome.
 */
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build, type Plugin } from 'esbuild';
import { fileProblems } from './lib/filecheck';
import { cssAscii, htmlAscii, rewriteJsEscapes } from './lib/transport';
import { buildDate, OFFLINE_VERSION, versionedFileName } from './lib/version';

/* ------------------------------------------------------------------------------------------ */
/* Settings (D-48: every choice changeable here)                                              */
/* ------------------------------------------------------------------------------------------ */

const ROOT = process.cwd();
/** Astro output (DP_OUT_DIR as in astro.config). */
const DIST = resolve(ROOT, process.env.DP_OUT_DIR ?? 'dist');
const OUT_DIR = resolve(ROOT, process.env.DP_RELEASE_DIR ?? 'release');
const OUT = join(OUT_DIR, 'dry-powder.html');
const OUT_VERSIONED = join(OUT_DIR, versionedFileName());
const OUT_TMP = join(OUT_DIR, '.dry-powder.tmp.html');
/** GitHub Pages base path of every site link in dist/. */
const BASE = '/Private-Equity-Learning-Tool/';
const MB = 1024 * 1024;
/** Target and hard limit of the file size (docs/OFFLINE.md §3.10). */
const TARGET_BYTES = 3 * MB;
const MAX_BYTES = 5 * MB;
/** Font files that are embedded (fontsource subsets); every other @font-face is dropped. */
const FONT_KEEP = [
  /^plus-jakarta-sans-latin-(400|500|600|700|800)-normal$/,
  /^jetbrains-mono-latin-(500|600)-normal$/,
  /^stix-two-text-latin-400-(normal|italic)$/,
];
/** Folders searched for island sources (the chunk name is the component file name). */
const ISLAND_DIRS = ['src/components'];
/** The website (GitHub Pages), named in the loading text for the iPad. */
const WEBSITE = 'https://hnd7k02.github.io/Private-Equity-Learning-Tool/';
/** Browsers of the work PC and the iPad (esbuild target). */
const TARGET = ['chrome100', 'edge100', 'safari15'];

/* ------------------------------------------------------------------------------------------ */

/** One page in the data block. */
interface PageRec {
  /** <title> */
  t: string;
  /** module family (data-family on <html> and <body>) */
  f?: string;
  /** 1 = the page sets the `js` class on <html> (Fund-Zeitraffer intro) */
  j?: 1;
  /** main content HTML */
  h: string;
}

const log = (...a: unknown[]) => console.log('[offline]', ...a);
const fail = (msg: string): never => {
  console.error(`[offline] ERROR: ${msg}`);
  process.exit(1);
};

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

function routeOf(file: string): string {
  const rel = relative(DIST, file).split('\\').join('/');
  if (rel === '404.html') return '/404/';
  return `/${rel.replace(/index\.html$/, '')}`;
}

/** "/Private-Equity-Learning-Tool/module/x/1/" → "/module/x/1/" */
function stripBase(path: string): string {
  if (path.startsWith(BASE)) return `/${path.slice(BASE.length)}`;
  if (`${path}/` === BASE) return '/';
  return path;
}

const decodeEntities = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&');

function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? m[1] : undefined;
}

/** Inner HTML of <main id="main" …>. */
function extractMain(html: string): string {
  const open = html.indexOf('<main id="main"');
  if (open < 0) fail('page without <main id="main">');
  const start = html.indexOf('>', open) + 1;
  const end = html.lastIndexOf('</main>');
  if (end < start) fail('cannot find the end of <main>');
  return html.slice(start, end);
}

/** Skip link and header: everything between <body> and <main>. */
function extractTop(html: string): string {
  const body = html.indexOf('<body');
  const start = html.indexOf('>', body) + 1;
  const end = html.indexOf('<main id="main"');
  return html.slice(start, end);
}

function extractFooter(html: string): string {
  const s = html.lastIndexOf('<footer');
  if (s < 0) fail('page without <footer>');
  const e = html.indexOf('</footer>', s) + '</footer>'.length;
  return html.slice(s, e);
}

/** Site links (and the 404 page's search form) become hash routes so they stay in the file. */
const rewriteHrefs = (s: string) =>
  s
    .replace(/(href|action)="\/Private-Equity-Learning-Tool\/?/g, '$1="#/')
    .replace(/(href|action)="#\/\/+/g, '$1="#/');

/** Removes the scripts and the active marks from the header (the router sets them). */
function cleanTop(raw: string): string {
  return rewriteHrefs(
    raw
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
      .replace(/\sclass="nav-pill is-active"/g, ' class="nav-pill"')
      .replace(/\saria-current="page"/g, ''),
  );
}

/** Cleans a page's main content for the offline file. */
function cleanMain(raw: string, cssOut: Set<string>): { html: string; js: boolean } {
  let s = raw;
  let js = false;
  // inline styles found in the body move to the global CSS
  s = s.replace(/<style>([\s\S]*?)<\/style>/g, (_m, css: string) => {
    cssOut.add(css);
    return '';
  });
  // Astro's island loader and page scripts are replaced by the offline runtime; the inline
  // scripts of the module header (stepper scroll, view-transition direction) and the Zeitraffer
  // («js» class) are redone by the router (src/offline/main.tsx)
  s = s.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (_m, body: string) => {
    if (/classList\.add\(['"]js['"]\)/.test(body)) js = true;
    return '';
  });
  // islands render in the browser: drop the pre-rendered markup and loader attributes
  s = s.replace(/(<astro-island\b[^>]*>)[\s\S]*?(<\/astro-island>)/g, (_m, open: string) => {
    const o = open
      .replace(/\scomponent-url="[^"]*\/_astro\/([A-Za-z0-9_-]+)\.[^"]*"/, ' data-dp-island="$1"')
      .replace(/\srenderer-url="[^"]*"/, '')
      .replace(/\sbefore-hydration-url="[^"]*"/, '')
      .replace(/\sopts="[^"]*"/, '')
      .replace(/\sclient="[^"]*"/, '')
      .replace(/\sawait-children(="")?/, '')
      .replace(/\sssr(="")?/, '');
    return `${o}</astro-island>`;
  });
  return { html: rewriteHrefs(s), js };
}

/* ------------------------------------------------------------------------------------------ */
/* CSS and fonts                                                                               */
/* ------------------------------------------------------------------------------------------ */

function processCss(css: string): { css: string; fonts: string[] } {
  const fontsSeen = new Set<string>();
  const astro = join(DIST, '_astro');
  const files = readdirSync(astro);
  const out = css.replace(/@font-face\s*\{[^}]*\}/g, (block) => {
    const m = /url\((?:"|')?[^)"']*\/_astro\/([a-z0-9-]+)\.[A-Za-z0-9_-]+\.woff2(?:"|')?\)/.exec(
      block,
    );
    if (!m) return '';
    const name = m[1]!;
    if (!FONT_KEEP.some((re) => re.test(name))) return '';
    const file = files.find((f) => f.startsWith(`${name}.`) && f.endsWith('.woff2'));
    if (!file) fail(`font file for ${name} missing`);
    if (fontsSeen.has(name)) return '';
    fontsSeen.add(name);
    const b64 = readFileSync(join(astro, file!)).toString('base64');
    return block.replace(/src:[^;}]*/, `src:url(data:font/woff2;base64,${b64}) format("woff2")`);
  });
  return { css: out, fonts: [...fontsSeen].sort() };
}

/* ------------------------------------------------------------------------------------------ */
/* JavaScript bundle                                                                           */
/* ------------------------------------------------------------------------------------------ */

/** Island name → source file, from the island folders (one component per file name). */
function islandSources(): Map<string, string> {
  const out = new Map<string, string>();
  const scan = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) scan(p);
      else if (name.endsWith('.tsx')) {
        const key = name.replace(/\.tsx$/, '');
        if (!out.has(key)) out.set(key, p);
      }
    }
  };
  for (const d of ISLAND_DIRS) scan(join(ROOT, d));
  return out;
}

function islandsPlugin(names: string[], sources: Map<string, string>): Plugin {
  return {
    name: 'dp-islands',
    setup(b) {
      b.onResolve({ filter: /^virtual:dp-islands$/ }, () => ({
        path: 'dp-islands',
        namespace: 'dp',
      }));
      b.onLoad({ filter: /.*/, namespace: 'dp' }, () => {
        const lines = names.map(
          (n, i) => `import * as I${i} from ${JSON.stringify(sources.get(n)!)};`,
        );
        const map = names.map((n, i) => `  ${JSON.stringify(n)}: I${i},`).join('\n');
        return {
          contents: `${lines.join('\n')}\nexport const ISLANDS = {\n${map}\n};\n`,
          loader: 'ts',
          resolveDir: ROOT,
        };
      });
    },
  };
}

/** A script as esbuild wrote it and as it goes into the file. */
interface InlineScript {
  original: string;
  js: string;
}

/**
 * esbuild options shared by both scripts. ASCII output; characters above U+FFFF as surrogate
 * pairs instead of the code point form \u{…}, which is not on the tested list.
 */
const ASCII_OUTPUT = {
  charset: 'ascii',
  supported: { 'unicode-escapes': false },
} as const;

async function bundleJs(islandNames: string[], sources: Map<string, string>) {
  const res = await build({
    entryPoints: [join(ROOT, 'src/offline/main.tsx')],
    bundle: true,
    write: false,
    format: 'iife',
    // DP_DEBUG=1 keeps names and line breaks for readable stack traces while debugging.
    minify: process.env.DP_DEBUG !== '1',
    legalComments: 'none',
    ...ASCII_OUTPUT,
    target: TARGET,
    jsx: 'automatic',
    jsxImportSource: 'preact',
    tsconfig: join(ROOT, 'tsconfig.json'),
    // island CSS is already in the page CSS collected from dist/
    loader: { '.css': 'empty' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.DEV': 'false',
      'import.meta.env.PROD': 'true',
      'import.meta.env.SSR': 'false',
      'import.meta.env.BASE_URL': JSON.stringify(BASE),
    },
    banner: { js: 'window.__DP_OFFLINE__=true;' },
    plugins: [islandsPlugin(islandNames, sources)],
    logLevel: 'warning',
  });
  const text = res.outputFiles[0]!.text;
  if (/import\.meta/.test(text))
    fail('main script still uses import.meta (not in a classic script)');
  return inlineScript(text, 'main script');
}

/**
 * Makes a script safe to inline and to send by mail: no "</script" or "<!--" and the few escapes
 * with a transport-safe twin rewritten. No String.raw (the tag sees the raw escapes). Whether the
 * result is transport-safe, compiles and still means the same is checked on the written file
 * (scripts/lib/filecheck.ts).
 */
function inlineScript(code: string, label: string): InlineScript {
  const original = code.trim();
  if (original.includes('String.raw')) fail(`${label} contains String.raw`);
  const js = rewriteJsEscapes(
    original.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\u0021--'),
  );
  return { original, js };
}

/** Start diagnostics, bundled like the main script with the values measured at build time. */
async function bundleDiagnose(values: { v: number; d: string; ld: number; lm: number }) {
  const res = await build({
    entryPoints: [join(ROOT, 'src/offline/diagnose.ts')],
    bundle: true,
    write: false,
    format: 'iife',
    minify: true,
    legalComments: 'none',
    ...ASCII_OUTPUT,
    target: TARGET,
    define: { __DP_DIAG__: JSON.stringify(values) },
    logLevel: 'warning',
  });
  return inlineScript(res.outputFiles[0]!.text, 'diagnostics script');
}

/** SHA-256 of a file as read from disk (hex). */
const sha256 = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

/** dd.mm.yyyy for the loading text and the diagnostics. */
const dateDe = (iso: string) => iso.split('-').reverse().join('.');

/* ------------------------------------------------------------------------------------------ */

async function main(): Promise<void> {
  if (!existsSync(DIST)) fail(`${DIST} missing: run \`astro build\` first`);
  const files = walk(DIST).filter((f) => !relative(DIST, f).startsWith('_astro'));
  const pages: Record<string, PageRec> = {};
  const aliases: Record<string, string> = {};
  const cssParts: string[] = [];
  const cssSeen = new Set<string>();
  const bodyCss = new Set<string>();
  const islandNames = new Set<string>();
  let top = '';
  let footer = '';
  let glossary = '';

  for (const file of files.sort()) {
    const html = readFileSync(file, 'utf8');
    const route = routeOf(file);
    const refresh = /<meta http-equiv="refresh" content="\d+;\s*url=([^"]+)"/.exec(html);
    if (refresh) {
      aliases[route] = stripBase(decodeEntities(refresh[1]!));
      continue;
    }
    const htmlTag = /<html\b[^>]*>/.exec(html)?.[0] ?? '';
    const family = attr(htmlTag, 'data-family');
    const title = decodeEntities(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? 'Dry Powder');

    // CSS: linked files and head <style> blocks, deduplicated in order of appearance
    const head = html.slice(0, html.indexOf('</head>'));
    for (const m of head.matchAll(/<link rel="stylesheet" href="([^"]+\.css)"/g)) {
      const href = m[1]!;
      if (cssSeen.has(href)) continue;
      cssSeen.add(href);
      const rel = stripBase(href).replace(/^\//, '');
      cssParts.push(readFileSync(join(DIST, rel), 'utf8'));
    }
    for (const m of head.matchAll(/<style>([\s\S]*?)<\/style>/g)) {
      if (cssSeen.has(m[1]!)) continue;
      cssSeen.add(m[1]!);
      cssParts.push(m[1]!);
    }

    const main = cleanMain(extractMain(html), bodyCss);
    for (const m of main.html.matchAll(/data-dp-island="([A-Za-z0-9_-]+)"/g)) {
      islandNames.add(m[1]!);
    }
    pages[route] = {
      t: title,
      ...(family ? { f: family } : {}),
      ...(main.js ? { j: 1 as const } : {}),
      h: main.html,
    };

    if (route === '/') {
      top = cleanTop(extractTop(html));
      footer = rewriteHrefs(extractFooter(html));
      const g = /<script type="application\/json" id="glossary-data">([\s\S]*?)<\/script>/.exec(
        html,
      );
      if (!g) fail('home page without #glossary-data');
      const cfg = JSON.parse(g![1]!) as { href: string };
      cfg.href = `#${stripBase(cfg.href)}`;
      glossary = JSON.stringify(cfg);
    }
  }
  if (!pages['/']) fail('home page missing');
  if (!pages['/404/']) fail('404 page missing');
  if (!top || !footer || !glossary) fail('chrome (header, footer, glossary block) incomplete');
  for (const [from, to] of Object.entries(aliases)) {
    if (!pages[to]) fail(`alias ${from} → ${to} has no page`);
  }

  // leftovers that would need the network: a local path (the file has no neighbours), Astro's
  // asset folder, or an external resource (links to external sources may stay: the router opens
  // them in a new tab, src/offline/main.tsx, and they load nothing into the file)
  const parts: [string, string][] = [
    ['header', top],
    ['footer', footer],
    ...Object.entries(pages).map(([r, p]) => [r, p.h] as [string, string]),
  ];
  for (const [where, h] of parts) {
    const bad =
      /(?:src|href|action|poster|srcset)="\/(?!\/)|\/_astro\/|(?:src|poster|srcset|action)="(?:https?:)?\/\//.exec(
        h,
      );
    if (bad)
      fail(`reference outside the file in ${where}: …${h.slice(bad.index - 40, bad.index + 60)}…`);
    if (/<img\b[^>]*\ssrc="(?!data:)/.test(h)) fail(`image without a data URI in ${where}`);
  }

  const processed = processCss([...cssParts, ...bodyCss].join('\n'));
  const cssSource = processed.css;
  const cssAsciiResult = cssAscii(cssSource);
  const css = cssAsciiResult.css;
  if (/url\(\s*(?!["']?data:)(?!["']?#)/.test(css)) fail('CSS still references external files');
  if (/@import\b/.test(css)) fail('CSS still has @import');
  if (cssAsciiResult.unsafe.length)
    fail(`CSS characters without a transport-safe escape: ${cssAsciiResult.unsafe.join(', ')}`);

  const sources = islandSources();
  const names = [...islandNames].sort();
  for (const n of names) if (!sources.has(n)) fail(`island source ${n}.tsx not found`);
  const mainScript = await bundleJs(names, sources);
  const js = mainScript.js;

  const built = buildDate();
  const version = { number: OFFLINE_VERSION.number, date: built };
  const versionLabel = `${OFFLINE_VERSION.number} (${dateDe(built)})`;
  const data = { built, version, base: BASE, pages, aliases, chrome: { top, footer, glossary } };
  const json = JSON.stringify(data);
  const packed = gzipSync(Buffer.from(json, 'utf8'), { level: 9 }).toString('base64');

  const csp = [
    "default-src 'none'",
    // inline scripts instead of a hash: a character changed in transport must not block the
    // script silently; everything else stays locked
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    'img-src data:',
    'font-src data:',
    "connect-src 'none'",
    "media-src 'none'",
    "object-src 'none'",
    "frame-src 'none'",
    "worker-src 'none'",
    "manifest-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  const favicon = readFileSync(join(DIST, 'favicon.svg'), 'utf8');
  const icon = `data:image/svg+xml,${encodeURIComponent(favicon.trim()).replace(/'/g, '%27')}`;

  const diagnose = await bundleDiagnose({
    v: OFFLINE_VERSION.number,
    d: dateDe(built),
    ld: packed.length,
    lm: js.length,
  });
  const description = htmlAscii(
    'Dry Powder: ein interaktives Lerntool für Private Markets. Offline-Datei, nur zu Bildungszwecken. Keine Anlageberatung.',
  );
  const loading = htmlAscii(
    `Dry Powder ${versionLabel} wird geladen … Bleibt nur dieser Text stehen (ohne gelben Diagnose-Kasten), führt diese Ansicht kein JavaScript aus, zum Beispiel die Vorschau der iPad-Dateien-App. Öffne die Datei am Computer in Chrome, Edge oder Safari und erlaube JavaScript. Auf dem iPad öffnest du stattdessen die Website:`,
  );
  // a plain link works without JavaScript; iPadOS cannot open a local .html as a page (review I4)
  const website = `<a href="${WEBSITE}">${WEBSITE.replace(/^https:\/\//, '').replace(/\/$/, '')}</a>`;

  // #dp-top and #dp-bottom are display:contents: the header and footer become boxes of <body>
  // as on the website, so the sticky header sticks to the page, not to a wrapper (review R1).
  const html = `<!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<meta name="description" content="${description}">
<meta name="theme-color" content="#F4F5F7">
<meta name="dp-built" content="${built}">
<meta name="dp-version" content="${OFFLINE_VERSION.number}">
<title>Dry Powder</title>
<link rel="icon" href="${icon}">
<style>${css}</style>
</head>
<body>
<div id="dp-top" style="display:contents"></div>
<main id="main" tabindex="-1"><p class="container" id="dp-loading" style="padding:48px 16px;font-family:system-ui,sans-serif">${loading} ${website}</p></main>
<div id="dp-bottom" style="display:contents"></div>
<div id="dp-announcer" class="sr-only" aria-live="polite"></div>
<script id="dp-diag">${diagnose.js}</script>
<script id="dp-data" type="application/octet-stream">${packed}</script>
<script id="dp-main">${js}</script>
</body>
</html>
`;

  // Write to a temporary file and check the bytes read back from disk: ASCII only, only tested
  // escapes, mail simulation without effect, no ES module, classic scripts compile and mean the
  // same as the esbuild output, CSS decodes to its source, lengths as the diagnostics expects
  // them. Only then the release files are replaced.
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT_TMP, html);
  const problems = fileProblems(readFileSync(OUT_TMP), {
    scripts: { 'dp-diag': diagnose.original, 'dp-main': mainScript.original },
    css: cssSource,
    lengths: { 'dp-main': js.length },
  });
  if (problems.length) {
    // DP_KEEP=1 keeps the rejected file for debugging
    if (process.env.DP_KEEP !== '1') rmSync(OUT_TMP, { force: true });
    fail(`file is not transport-safe:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  }
  renameSync(OUT_TMP, OUT);
  copyFileSync(OUT, OUT_VERSIONED);
  const hash = sha256(OUT);
  if (sha256(OUT_VERSIONED) !== hash)
    fail(`${basename(OUT_VERSIONED)} differs from ${basename(OUT)}`);
  const size = statSync(OUT).size;
  const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
  log(
    `pages ${Object.keys(pages).length}, aliases ${Object.keys(aliases).length}, islands ${names.length}, fonts ${processed.fonts.length}`,
  );
  log(
    `css ${kb(css.length)} · js ${kb(Buffer.byteLength(js))} · data ${kb(packed.length)} (json ${kb(json.length)})`,
  );
  log(`${basename(OUT)}: ${(size / MB).toFixed(2)} MB → ${relative(ROOT, OUT)}`);
  log(`version ${versionLabel} · copy ${relative(ROOT, OUT_VERSIONED)} · transport check passed`);
  log(`sha256 ${hash} (both files)`);
  if (size > MAX_BYTES) fail(`file is larger than ${MAX_BYTES / MB} MB`);
  if (size > TARGET_BYTES)
    console.warn(`[offline] WARNING: file is larger than the ${TARGET_BYTES / MB} MB target`);
}

main().catch((e) => fail(e instanceof Error ? (e.stack ?? e.message) : String(e)));
