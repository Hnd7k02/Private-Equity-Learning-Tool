/**
 * `npm run lint:links`: internal link check.
 *
 * - Source (always): every Markdown link `](/…)` and `href="/…"` in MDX points to a route that
 *   the site builds (modules, sections, labs, atlas profiles, glossary, about).
 * - Build (when dist/ exists, e.g. after `npm run build`): every internal <a href> and asset in
 *   every built HTML page resolves to a file in dist/ (anchors on the target page are checked).
 *
 * Exit code 1 on any broken link.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const DIST = resolve(ROOT, process.env.DP_OUT_DIR ?? 'dist');
const BASE = (process.env.BASE_PATH ?? '/Private-Equity-Learning-Tool').replace(/\/?$/, '/');
const errors: string[] = [];

function walk(dir: string, ext: RegExp): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p, ext));
    else if (ext.test(name)) out.push(p);
  }
  return out;
}

/* ---------- Source links in MDX ---------- */
function knownRoutes(): Set<string> {
  const routes = new Set<string>(['/', '/labore/', '/gp-atlas/', '/glossar/', '/ueber/']);
  for (const sub of ['matrix', 'heatmap', 'vergleich', 'quiz']) routes.add(`/gp-atlas/${sub}/`);
  const modules = readFileSync(join(ROOT, 'src/data/modules.ts'), 'utf8');
  for (const m of modules.matchAll(/slug: '([a-z0-9-]+)'/g)) {
    routes.add(`/module/${m[1]}/`);
    for (const s of ['1', '2', '3', '4', 'quiz']) routes.add(`/module/${m[1]}/${s}/`);
  }
  const labs = readFileSync(join(ROOT, 'src/data/labs.ts'), 'utf8');
  for (const m of labs.matchAll(/id: '([a-z0-9-]+)'/g)) routes.add(`/labore/${m[1]}/`);
  const gpFile = join(ROOT, 'src/data/gp/gp-atlas.json');
  if (existsSync(gpFile)) {
    const gp = JSON.parse(readFileSync(gpFile, 'utf8')) as { gps: Array<{ id: string }> };
    for (const g of gp.gps) routes.add(`/gp-atlas/${g.id}/`);
  }
  return routes;
}

const routes = knownRoutes();
for (const f of walk(join(ROOT, 'src/content'), /\.mdx$/)) {
  const text = readFileSync(f, 'utf8');
  const links = [
    ...text.matchAll(/\]\((\/[^)\s#?]*)[^)]*\)/g),
    ...text.matchAll(/href="(\/[^"#?]*)[^"]*"/g),
    ...text.matchAll(/\sto="(\/[^"#?]*)[^"]*"/g),
  ];
  for (const m of links) {
    let path = m[1]!;
    if (!path.endsWith('/')) path += '/';
    if (!routes.has(path)) errors.push(`${relative(ROOT, f)}: unknown route ${m[1]}`);
  }
}

/* ---------- Built HTML ---------- */
let pages = 0;
if (existsSync(DIST)) {
  const html = walk(DIST, /\.html$/);
  pages = html.length;
  const idCache = new Map<string, Set<string>>();
  const idsOf = (file: string) => {
    let ids = idCache.get(file);
    if (!ids) {
      ids = new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));
      idCache.set(file, ids);
    }
    return ids;
  };
  const resolve = (urlPath: string): string | null => {
    if (!urlPath.startsWith(BASE)) return null;
    const rel = decodeURIComponent(urlPath.slice(BASE.length));
    const candidates = [join(DIST, rel), join(DIST, rel, 'index.html'), join(DIST, `${rel}.html`)];
    for (const c of candidates) if (existsSync(c) && statSync(c).isFile()) return c;
    return null;
  };
  for (const file of html) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const url = m[1]!.replace(/&amp;/g, '&');
      if (/^(https?:|mailto:|data:|tel:|javascript:)/.test(url)) continue;
      if (url.startsWith('#')) {
        const id = url.slice(1);
        if (id && !idsOf(file).has(id))
          errors.push(`${relative(ROOT, file)}: missing anchor ${url}`);
        continue;
      }
      const [pathAndQuery, hash] = url.split('#');
      const path = pathAndQuery!.split('?')[0]!;
      if (!path.startsWith('/')) continue;
      if (!path.startsWith(BASE)) {
        errors.push(`${relative(ROOT, file)}: link without base path ${url}`);
        continue;
      }
      const target = resolve(path);
      if (!target) {
        errors.push(`${relative(ROOT, file)}: broken link ${url}`);
        continue;
      }
      if (hash && target.endsWith('.html') && !idsOf(target).has(hash)) {
        errors.push(`${relative(ROOT, file)}: missing anchor ${url}`);
      }
    }
  }
}

if (errors.length) {
  for (const e of [...new Set(errors)]) console.error(e);
  console.error(`\nlint:links: ${errors.length} broken link(s).`);
  process.exit(1);
}
console.log(
  `lint:links: MDX links ok${existsSync(DIST) ? `, ${pages} built pages ok` : ' (no dist/, build links not checked)'}.`,
);
