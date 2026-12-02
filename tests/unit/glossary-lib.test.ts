import { describe, expect, it } from 'vitest';
import {
  ALPHABET,
  DIGIT_BUCKET,
  compareTerms,
  fold,
  groupByLetter,
  indexLetter,
  letterAnchor,
  matchRanges,
  matchesTokens,
  searchText,
  searchTokens,
  termAnchor,
} from '@/lib/glossary';

describe('glossary helpers', () => {
  it('folds accents and case without changing the length', () => {
    expect(fold('Übergang É')).toBe('ubergang e');
    expect(fold('Übergang').length).toBe('Übergang'.length);
  });
  it('splits queries into tokens and matches all of them', () => {
    expect(searchTokens('  Capital, Call ')).toEqual(['capital', 'call']);
    expect(searchTokens('')).toEqual([]);
    const hay = searchText(['Capital Call', undefined, 'Abruf']);
    expect(matchesTokens(hay, ['capital', 'abruf'])).toBe(true);
    expect(matchesTokens(hay, ['carry'])).toBe(false);
    expect(matchesTokens(hay, [])).toBe(true);
  });
  it('finds index letters and anchors', () => {
    expect(indexLetter('Übernahme')).toBe('U');
    expect(indexLetter('2 und 20')).toBe(DIGIT_BUCKET);
    expect(indexLetter('«Hurdle»')).toBe('#');
    expect(letterAnchor(DIGIT_BUCKET)).toBe('letter-0-9');
    expect(letterAnchor('C')).toBe('letter-c');
    expect(termAnchor('carry')).toBe('term-carry');
    expect(ALPHABET).toHaveLength(26);
  });
  it('sorts and groups terms', () => {
    const groups = groupByLetter(['Carry', 'Abruf', '2 und 20', 'catch-up', '«x»'], (s) => s, 'de');
    expect(groups.map((g) => g.letter)).toEqual([DIGIT_BUCKET, 'A', 'C', '#']);
    expect(groups[2]!.items).toEqual(['Carry', 'catch-up']);
    expect(compareTerms('a', 'B', 'de')).toBeLessThan(0);
  });
  it('merges overlapping match ranges', () => {
    expect(matchRanges('Capital Call Capital', ['capital'])).toEqual([
      [0, 7],
      [13, 20],
    ]);
    expect(matchRanges('abcabc', ['abc', 'bca'])).toEqual([[0, 6]]);
    expect(matchRanges('x', [])).toEqual([]);
  });
});
