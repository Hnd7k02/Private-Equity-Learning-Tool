/**
 * Content integrity (§2, §11): every <Num of> and <Fact id> used in MDX exists, every fact has a
 * source listed in src/content/sources*.md, every quiz is complete and well-formed, and MDX
 * imports only existing figure components.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NUMS, formatNum } from '@/lib/nums';
import { FACTS } from '@/content/facts';
import { QUIZZES } from '@/content/quiz';
import { MODULES } from '@/data/modules';
import { collectSources } from '@/lib/sources';

const ROOT = process.cwd();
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
const mdx = walk(join(ROOT, 'src/content/modules'), /\.mdx$/);
const sourceDocs = [
  join(ROOT, 'src/content/sources.md'),
  ...walk(join(ROOT, 'src/content/sources'), /\.md$/),
].map((f) => ({ file: f, markdown: readFileSync(f, 'utf8') }));
const sourceIds = new Set(collectSources(sourceDocs).map((s) => s.id));

describe('content references', () => {
  it.each(mdx.map((f) => [relative(ROOT, f), f] as const))(
    '%s uses registered Num and Fact',
    (_n, f) => {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/<Num\s+of="([^"]+)"/g))
        expect(NUMS[m[1]!], m[1]).toBeDefined();
      for (const m of text.matchAll(/<Fact\s+id="([^"]+)"/g))
        expect(FACTS[m[1]!], m[1]).toBeDefined();
      for (const m of text.matchAll(/^import\s+\w+\s+from\s+'@\/([^']+)';?$/gm)) {
        expect(existsSync(join(ROOT, 'src', m[1]!)), m[1]).toBe(true);
      }
      // no double period after an abbreviated amount («USD 2.4 Mio..»)
      for (const m of text.matchAll(/<Num\s+of="([^"]+)"[^>]*\/>\./g)) {
        const def = NUMS[m[1]!];
        if (def)
          expect(formatNum(def).endsWith('.'), `«${m[0]}» renders a double period`).toBe(false);
      }
      // the section ends with a Merksatz
      const body = text.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim();
      expect(body.endsWith('</Takeaway>'), 'section must end with <Takeaway>').toBe(true);
    },
  );

  it('every fact names a listed source', () => {
    for (const [id, f] of Object.entries(FACTS)) {
      expect(sourceIds.has(f.source), `${id} → ${f.source}`).toBe(true);
      expect(f.de.trim(), id).not.toBe('');
    }
  });

  it('source ids are unique across all source files', () => {
    const ids = collectSources(sourceDocs).map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('quizzes', () => {
  const quizzes = Object.values(QUIZZES);
  it('belong to known modules', () => {
    for (const q of quizzes)
      expect(
        MODULES.some((m) => m.slug === q.slug),
        q.slug,
      ).toBe(true);
  });
  it.each(quizzes.map((q) => [q.slug, q] as const))('%s is complete and well-formed', (_s, q) => {
    expect(q.quiz).toHaveLength(4);
    const all = [...q.quiz, q.checks['1'], q.checks['2'], q.checks['3'], q.checks['4']];
    const ids = all.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of all) {
      expect(x.prompt.de.trim(), x.id).not.toBe('');
      expect(x.options.length, x.id).toBeGreaterThanOrEqual(3);
      expect(x.options.length, x.id).toBeLessThanOrEqual(4);
      expect(x.correct, x.id).toBeGreaterThanOrEqual(0);
      expect(x.correct, x.id).toBeLessThan(x.options.length);
      const labels = x.options.map((o) => o.label.de);
      expect(new Set(labels).size, `${x.id} duplicate options`).toBe(labels.length);
      for (const o of x.options) {
        expect(o.label.de.trim(), x.id).not.toBe('');
        expect(o.explain.de.trim(), x.id).not.toBe('');
        expect(o.label.de + o.explain.de, x.id).not.toMatch(/ß|\d %|\d%|\.\.(?!\.)/);
      }
      expect(x.prompt.de, x.id).not.toMatch(/ß|\d %|\d%|\.\.(?!\.)/);
    }
  });
});
