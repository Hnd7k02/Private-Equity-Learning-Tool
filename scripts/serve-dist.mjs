/**
 * Minimal static server for the built site under the GitHub Pages base path, used by Playwright
 * and screenshot scripts (Astro 7 allows only one `astro preview` per project, which blocks
 * parallel test runs). No dependencies.
 *
 *   node scripts/serve-dist.mjs [--port 4321] [--dir dist] [--base /Private-Equity-Learning-Tool/]
 *
 * DP_OUT_DIR and BASE_PATH are read as defaults. Unknown paths get dist/404.html with status 404.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const port = Number(opt('port', process.env.PW_PORT ?? '4321'));
const dir = resolve(opt('dir', process.env.DP_OUT_DIR ?? 'dist'));
const base = opt('base', process.env.BASE_PATH ?? '/Private-Equity-Learning-Tool').replace(
  /\/?$/,
  '/',
);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

function send(res, file, status = 200) {
  res.writeHead(status, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(res);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let path = decodeURIComponent(url.pathname);
  if (path === base.slice(0, -1)) {
    res.writeHead(301, { location: base });
    return res.end();
  }
  if (!path.startsWith(base)) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    return res.end('outside base path');
  }
  const rel = path.slice(base.length);
  const target = join(dir, rel);
  if (!target.startsWith(dir)) {
    res.writeHead(403);
    return res.end();
  }
  if (existsSync(target) && statSync(target).isFile()) return send(res, target);
  if (existsSync(join(target, 'index.html'))) {
    if (!path.endsWith('/')) {
      res.writeHead(301, { location: `${path}/${url.search}` });
      return res.end();
    }
    return send(res, join(target, 'index.html'));
  }
  const notFound = join(dir, '404.html');
  if (existsSync(notFound)) return send(res, notFound, 404);
  res.writeHead(404);
  res.end('not found');
}).listen(port, () => {
  console.log(`serving ${dir} at http://localhost:${port}${base}`);
});
