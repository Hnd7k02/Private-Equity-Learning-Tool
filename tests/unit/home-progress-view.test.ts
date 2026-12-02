import { describe, expect, it } from 'vitest';
import { MODULES, PROGRESS_UNITS } from '@/data/modules';
import { emptyProgress, type Progress } from '@/lib/progress';
import { hoursText, journey, moduleChips, progressSummary } from '@/lib/home/progress-view';

const slugs = MODULES.map((m) => m.slug);
const seed: Progress = {
  v: 1,
  sections: {
    '01-landkarte/1': true,
    '01-landkarte/2': true,
    '01-landkarte/3': true,
    '01-landkarte/4': true,
    '02-fondsstruktur/1': true,
    '02-fondsstruktur/2': true,
    '02-fondsstruktur/3': true,
    '02-fondsstruktur/4': true,
    '03-j-kurve/1': true,
    '03-j-kurve/2': true,
    '03-j-kurve/3': true,
    '03-j-kurve/4': true,
    '04-buyout-lbo/1': true,
    '04-buyout-lbo/2': true,
  },
  quiz: {
    '01-landkarte': { best: 4, total: 4, passed: true },
    '02-fondsstruktur': { best: 3, total: 4, passed: true },
  },
  last: { slug: '04-buyout-lbo', section: '3' },
};

describe('progress summary of the home page', () => {
  it('is empty and not started on a first visit', () => {
    const s = progressSummary(emptyProgress(), slugs);
    expect(s).toMatchObject({ started: false, percent: 0, units: 0, doneModules: 0 });
    expect(s.totalUnits).toBe(PROGRESS_UNITS);
    expect(s.next).toEqual({ slug: '01-landkarte', section: '1' });
  });
  it('counts steps, modules and the next unit', () => {
    const s = progressSummary(seed, slugs);
    expect(s).toMatchObject({ started: true, units: 16, doneModules: 2, percent: 32 });
    expect(s.next).toEqual({ slug: '04-buyout-lbo', section: '3' });
  });
});

describe('section chips', () => {
  it('mark done, next and open', () => {
    expect(moduleChips(seed, '04-buyout-lbo')).toEqual({
      sections: ['done', 'done', 'next', 'open'],
      quiz: 'open',
      next: '3',
    });
    expect(moduleChips(seed, '03-j-kurve')).toEqual({
      sections: ['done', 'done', 'done', 'done'],
      quiz: 'next',
      next: 'quiz',
    });
    expect(moduleChips(seed, '01-landkarte').quiz).toBe('done');
    expect(moduleChips(seed, '01-landkarte').next).toBe('1');
  });
});

describe('journey along the path', () => {
  it('has no «Du bist hier» before any progress', () => {
    const j = journey(emptyProgress(), slugs);
    expect(j.here).toBeNull();
    expect(new Set(j.segments)).toEqual(new Set(['walked']));
  });
  it('walks up to the current module, half into it, ahead after', () => {
    const j = journey(seed, slugs);
    expect(j.here).toBe(3);
    expect(j.segments.slice(0, 5)).toEqual(['walked', 'walked', 'walked', 'half', 'ahead']);
  });
  it('keeps done modules walked after the current one', () => {
    const p: Progress = {
      ...seed,
      quiz: { ...seed.quiz, '06-kennzahlen': { best: 4, total: 4, passed: true } },
    };
    expect(journey(p, slugs).segments[5]).toBe('walked');
  });
});

describe('hours as text', () => {
  it('uses fractions', () => {
    expect(hoursText(150)).toBe('2½');
    expect(hoursText(165)).toBe('2¾');
    expect(hoursText(135)).toBe('2¼');
    expect(hoursText(180)).toBe('3');
    expect(hoursText(30)).toBe('½');
  });
});
