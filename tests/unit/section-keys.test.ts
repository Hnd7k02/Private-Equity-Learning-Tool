import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODULES } from '@/data/modules';
import { SECTION_KEY_NUMS, sectionKeyNums, takeawayText } from '@/data/section-keys';
import { GLOSSARY } from '@/data/glossary';
import { compileTerms, mdxTextBlocks, sectionTerms } from '@/lib/glosslink';
import { formatNum, getNum, NUMS } from '@/lib/nums';

const mdx = (slug: string, n: string) =>
  readFileSync(join(process.cwd(), 'src/content/modules', slug, 'de', `${n}.mdx`), 'utf8');
const SECTIONS = MODULES.flatMap((m) => ['1', '2', '3', '4'].map((n) => ({ slug: m.slug, n })));

describe('section rail: key numbers', () => {
  it('uses only registered numbers, two or three per section, labels without digits', () => {
    for (const [id, list] of Object.entries(SECTION_KEY_NUMS)) {
      expect(list.length, id).toBeGreaterThanOrEqual(2);
      expect(list.length, id).toBeLessThanOrEqual(3);
      for (const k of list) {
        expect(NUMS[k.of], `${id}: ${k.of}`).toBeDefined();
        expect(k.label.de, `${id}: ${k.of}`).not.toMatch(/\d/);
      }
    }
  });

  it('names real sections only', () => {
    const ids = new Set(SECTIONS.map((s) => `${s.slug}/${s.n}`));
    for (const id of Object.keys(SECTION_KEY_NUMS)) expect(ids.has(id), id).toBe(true);
  });

  it('gives every section that uses numbers in its text a key-number card', () => {
    for (const { slug, n } of SECTIONS) {
      if (!/<Num of=/.test(mdx(slug, n))) continue;
      expect(sectionKeyNums(slug, n).length, `${slug}/${n}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('has at least one tile per card that also appears in the text, where the text has numbers', () => {
    for (const { slug, n } of SECTIONS) {
      const body = mdx(slug, n);
      if (!/<Num of=/.test(body)) continue;
      const inText = sectionKeyNums(slug, n).filter((k) => body.includes(`of="${k.of}"`));
      expect(inText.length, `${slug}/${n}`).toBeGreaterThanOrEqual(1);
    }
  });

  it('returns no tiles for an unknown section', () => {
    expect(sectionKeyNums('xx', '9')).toEqual([]);
  });
});

describe('section rail: terms', () => {
  const terms = compileTerms(GLOSSARY);

  it('strips imports, headings, formulas, numbers, links and tags from MDX', () => {
    const body = [
      "import X from '@/x';",
      '',
      '## Kopf mit Carry',
      '',
      'Der **GP** bekommt <Num of="ex.carry" /> [Waterfall](/glossar/).',
      '',
      '<Formula>Hurdle</Formula>',
      '',
      '<Callout kind="warn">Ein Capital Call kommt.</Callout>',
      '',
      '| a | b |',
      '|---|---|',
      '| LP | 1 |',
    ].join('\n');
    const blocks = mdxTextBlocks(body);
    const text = blocks.join(' ');
    expect(text).not.toMatch(/import|Kopf|Formula|Hurdle|Num|Waterfall|\*\*|---/);
    expect(text).toContain('Der GP bekommt');
    expect(text).toContain('Ein Capital Call kommt.');
    expect(sectionTerms(body, terms)).toEqual(['gp', 'capital-call', 'lp']);
  });

  it('lists the terms of a section in order of first mention, at most eight', () => {
    for (const { slug, n } of SECTIONS) {
      const ids = sectionTerms(mdx(slug, n), terms);
      expect(ids.length, `${slug}/${n}`).toBeLessThanOrEqual(8);
      expect(new Set(ids).size, `${slug}/${n}`).toBe(ids.length);
    }
    expect(sectionTerms(mdx('05-waterfall', '2'), terms).slice(0, 2)).toEqual([
      'exit',
      'waterfall',
    ]);
    expect(sectionTerms(mdx('05-waterfall', '2'), terms, 3)).toHaveLength(3);
  });
});

describe('quiz result: takeaways', () => {
  const num = (k: string) => formatNum(getNum(k), 'de');

  it('extracts the takeaway of every section with its numbers', () => {
    for (const { slug, n } of SECTIONS) {
      const text = takeawayText(mdx(slug, n), num);
      expect(text, `${slug}/${n}`).toBeTruthy();
      expect(text, `${slug}/${n}`).not.toMatch(/[<>*]/);
    }
    expect(takeawayText(mdx('04-buyout-lbo', '1'), num)).toContain(num('ex.equityShare'));
  });

  it('returns null without a takeaway', () => {
    expect(takeawayText('Nur Text.', num)).toBeNull();
    expect(takeawayText('<Takeaway> </Takeaway>', num)).toBeNull();
  });
});
