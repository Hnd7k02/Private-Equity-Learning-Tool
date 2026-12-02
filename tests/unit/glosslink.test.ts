import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '@/data/glossary';
import { baseTerm, compileTerm, compileTerms, findMatches, linkSegments } from '@/lib/glosslink';

describe('glossary auto links', () => {
  const terms = compileTerms(GLOSSARY);

  it('compiles every regex of the glossary', () => {
    for (const e of GLOSSARY) expect(() => compileTerm(e), e.id).not.toThrow();
  });

  it('strips abbreviations in brackets from the term', () => {
    expect(baseTerm('General Partner (GP)')).toBe('General Partner');
    expect(baseTerm('Carry')).toBe('Carry');
  });

  it('links the first mention of a term only once per section', () => {
    const used = new Set<string>();
    const a = linkSegments('Der GP und der GP.', terms, used);
    expect(a.filter((s) => s.id === 'gp')).toHaveLength(1);
    const b = linkSegments('Noch ein GP.', terms, used);
    expect(b.some((s) => s.id === 'gp')).toBe(false);
  });

  it('does not link inside other words and respects case-sensitive regexes', () => {
    const used = new Set<string>();
    expect(linkSegments('GPS-Gerät und gp', terms, used).some((s) => s.id === 'gp')).toBe(false);
  });

  it('builds a literal word-boundary regex when no regex is given', () => {
    const t = compileTerm({
      id: 'x',
      term: 'Dry Powder',
      en: 'Dry powder',
      cat: 'Struktur',
      def: 'd',
    });
    expect(findMatches('Viel dry powder.', [t], new Set())).toEqual([
      { id: 'x', start: 5, end: 15, prio: 0 },
    ]);
    expect(findMatches('DryPowders', [t], new Set())).toEqual([]);
  });

  it('resolves overlaps: earlier first, then priority, then length', () => {
    const a = compileTerm({ id: 'a', term: 'Capital', en: 'a', cat: 'Struktur', def: 'd' });
    const b = compileTerm({ id: 'b', term: 'Capital Call', en: 'b', cat: 'Cashflows', def: 'd' });
    const m = findMatches('Ein Capital Call kommt.', [a, b], new Set());
    expect(m.map((x) => x.id)).toEqual(['b']);
    const segs = linkSegments('Ein Capital Call kommt.', [a, b], new Set());
    expect(segs).toEqual([
      { text: 'Ein ' },
      { text: 'Capital Call', id: 'b' },
      { text: ' kommt.' },
    ]);
    expect(linkSegments('nichts', [a, b], new Set())).toEqual([{ text: 'nichts' }]);
  });
});
