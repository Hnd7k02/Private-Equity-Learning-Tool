import { describe, expect, it } from 'vitest';
import { displayParts } from '@/lib/home/typo';

describe('display kerning', () => {
  it('splits final punctuation and intra-word hyphens', () => {
    expect(displayParts('zum Anfassen.')).toEqual([{ t: 'zum Anfassen' }, { t: '.', cls: 'pk' }]);
    expect(displayParts('Dein Lernpfad ist eine J-Kurve.')).toEqual([
      { t: 'Dein Lernpfad ist eine J' },
      { t: '-', cls: 'pkh' },
      { t: 'Kurve' },
      { t: '.', cls: 'pk' },
    ]);
    expect(displayParts('Wer kann was? Gut')).toEqual([
      { t: 'Wer kann was' },
      { t: '?', cls: 'pk' },
      { t: ' Gut' },
    ]);
    expect(displayParts('1.67×')).toEqual([{ t: '1.67×' }]);
  });
});
