/**
 * The file itself (docs/OFFLINE.md §3 and §4): size, CSP, nothing outside the file, the
 * byte-identical versioned copy, the transport rule on the bytes and the start diagnostics.
 * Static checks run once (chromium-1440); the diagnostics box is checked in every browser.
 */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileProblems } from '../../scripts/lib/filecheck';
import { simulateMail, transportProblems } from '../../scripts/lib/transport';
import { OFFLINE_VERSION, versionedFileName } from '../../scripts/lib/version';
import { FILE, expect, packed, test } from './fixtures';

const MB = 1024 * 1024;
const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');

test.describe('the file', () => {
  // Playwright needs the object pattern for the fixtures argument
  // eslint-disable-next-line no-empty-pattern
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'chromium-1440', 'static checks run once');
  });

  test('one file under 5 MB with a strict CSP and nothing outside it', () => {
    const size = statSync(FILE).size;
    expect(size).toBeLessThan(5 * MB);
    const html = readFileSync(FILE, 'utf8');
    const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1];
    expect(csp).toBeTruthy();
    for (const rule of [
      "default-src 'none'",
      "script-src 'unsafe-inline'",
      'img-src data:',
      'font-src data:',
      "connect-src 'none'",
      "form-action 'none'",
    ]) {
      expect(csp).toContain(rule);
    }
    expect(csp).not.toContain('sha256');
    expect(html).not.toMatch(/<(script|link|img|iframe)\b[^>]*\s(src|href)="(?!data:|#)/i);
    expect(html).not.toMatch(/url\(\s*["']?(https?:|\/\/|\/)/i);
    expect(html).not.toMatch(/type="module"/);
    expect(html.match(/@font-face/g)?.length).toBe(9);
  });

  test('the versioned copy is byte-identical and the version is in the file', () => {
    const copy = join(dirname(FILE), versionedFileName());
    expect(versionedFileName()).toBe(`dry-powder-v${OFFLINE_VERSION.number}.html`);
    expect(sha(copy)).toBe(sha(FILE));
    const html = readFileSync(FILE, 'utf8');
    expect(html).toContain(`<meta name="dp-version" content="${OFFLINE_VERSION.number}">`);
    expect(packed().version.number).toBe(OFFLINE_VERSION.number);
  });

  test('transport rule: ASCII only, tested escapes only, the mail does not change it', () => {
    const bytes = readFileSync(FILE);
    for (const b of bytes) {
      if (b !== 0x0a && (b < 0x20 || b > 0x7e)) throw new Error(`byte 0x${b.toString(16)}`);
    }
    const text = bytes.toString('latin1');
    expect(transportProblems(text)).toEqual([]);
    expect(simulateMail(text, true)).toBe(text);
    // the same check as the build, on the committed bytes; scripts compared with themselves
    const scripts = Object.fromEntries(
      [...text.matchAll(/<script id="(dp-diag|dp-main)">([\s\S]*?)<\/script>/g)].map((m) => [
        m[1]!,
        m[2]!,
      ]),
    );
    expect(Object.keys(scripts).sort()).toEqual(['dp-diag', 'dp-main']);
    expect(fileProblems(bytes, { scripts })).toEqual([]);
  });

  test('the loading text works without JavaScript and names the way for the iPad', () => {
    const html = readFileSync(FILE, 'utf8');
    const loading =
      /<p class="container" id="dp-loading"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '';
    expect(loading).toContain('am Computer');
    expect(loading).toContain('href="https://hnd7k02.github.io/Private-Equity-Learning-Tool/"');
  });

  test('all pages, aliases, the chrome and the disclaimer are packed', () => {
    const { pages, aliases, chrome } = packed();
    expect(Object.keys(pages).length + Object.keys(aliases).length).toBe(95);
    expect(pages['/']).toBeTruthy();
    expect(pages['/404/']).toBeTruthy();
    expect(aliases['/module/05-waterfall/']).toBe('/module/05-waterfall/1/');
    expect(chrome.footer).toContain('Nur zu Bildungszwecken. Keine Anlageberatung.');
    expect(chrome.footer).toContain('Beispielwerte, keine Marktdaten.');
    expect(JSON.parse(chrome.glossary).href).toBe('#/glossar/');
  });
});

test('a damaged data block shows the start diagnostics after 4 s', async ({ page, guard }) => {
  const html = readFileSync(FILE, 'utf8');
  const marker = '<script id="dp-data" type="application/octet-stream">';
  const at = html.indexOf(marker) + marker.length;
  const dir = mkdtempSync(join(tmpdir(), 'dp-diag-'));
  const broken = join(dir, 'dry-powder.html');
  writeFileSync(broken, `${html.slice(0, at)}AAAA${html.slice(at + 40)}`);
  await page.goto(pathToFileURL(broken).href);
  const box = page.locator('#dp-diagnose');
  await expect(box).toBeVisible({ timeout: 8000 });
  await expect(box).toContainText('Start-Diagnose');
  await expect(box).toContainText(/__DP_OFFLINE__\): ja/);
  await expect(box).toContainText(/__DP_READY__\): nein/);
  await expect(box).toContainText('ABWEICHUNG');
  await expect(box).toContainText('lokal');
  // the broken file is expected to throw: these errors are the point of the test
  guard.errors.length = 0;
});
