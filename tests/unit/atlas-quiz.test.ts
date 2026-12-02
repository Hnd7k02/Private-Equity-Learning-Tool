import { describe, expect, it } from 'vitest';
import { GPS, GP_QUIZ } from '@/data/gp';
import type { GpQuizQuestion } from '@/data/gp';
import {
  DIFFICULTIES,
  ROUND_SIZE,
  hash,
  optionsFor,
  pickRound,
  roundVariety,
  scoreBand,
  shuffle,
} from '@/lib/atlas/quiz';
import { mulberry32 } from '@/lib/pm/rng';

const HOUSES = GPS.map((g) => g.id);

describe('pickRound', () => {
  it('is reproducible for a seed and differs between seeds', () => {
    const a = pickRound(GP_QUIZ, 42).map((q) => q.id);
    expect(pickRound(GP_QUIZ, 42).map((q) => q.id)).toEqual(a);
    const others = [1, 2, 3, 4, 5].map((s) =>
      pickRound(GP_QUIZ, s)
        .map((q) => q.id)
        .join(),
    );
    expect(new Set(others).size).toBeGreaterThan(1);
  });

  it.each([1, 2, 3, 17, 99, 1001, 123456])(
    'seed %i: 6 questions, 2 per difficulty, in order',
    (seed) => {
      const round = pickRound(GP_QUIZ, seed);
      expect(round).toHaveLength(ROUND_SIZE);
      expect(round.map((q) => q.difficulty)).toEqual([
        'easy',
        'easy',
        'medium',
        'medium',
        'hard',
        'hard',
      ]);
      expect(new Set(round.map((q) => q.id)).size).toBe(ROUND_SIZE);
    },
  );

  it('uses as many different houses and categories as possible', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const v = roundVariety(pickRound(GP_QUIZ, seed));
      expect(v.houses, `seed ${seed}`).toBe(ROUND_SIZE);
      expect(v.categories, `seed ${seed}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('covers every question over many rounds', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++)
      for (const q of pickRound(GP_QUIZ, seed)) seen.add(q.id);
    expect(seen.size).toBe(GP_QUIZ.length);
  });

  it('takes what exists when a difficulty is short', () => {
    const only = GP_QUIZ.filter((q) => q.difficulty !== 'hard').slice(0, 3);
    const round = pickRound(only, 5);
    expect(round.length).toBeLessThanOrEqual(3);
    expect(round.every((q) => q.difficulty !== 'hard')).toBe(true);
  });
});

describe('optionsFor', () => {
  it('gives 4 distinct houses incl. the solution and the mix-up', () => {
    for (const q of GP_QUIZ) {
      const opts = optionsFor(q, HOUSES, 9);
      expect(opts).toHaveLength(4);
      expect(new Set(opts).size).toBe(4);
      expect(opts).toContain(q.gp);
      expect(opts).toContain(q.notThis.gp);
      for (const o of opts) expect(HOUSES).toContain(o);
    }
  });

  it('is stable per seed and shuffles the position of the solution', () => {
    const q = GP_QUIZ[0]!;
    expect(optionsFor(q, HOUSES, 3)).toEqual(optionsFor(q, HOUSES, 3));
    const positions = new Set<number>();
    for (let s = 0; s < 40; s++) positions.add(optionsFor(q, HOUSES, s).indexOf(q.gp));
    expect(positions.size).toBeGreaterThan(2);
  });

  it('copes with a mix-up equal to the solution and few houses', () => {
    const q = { id: 'x', gp: 'a', notThis: { gp: 'a', why: '' } } as unknown as GpQuizQuestion;
    expect(optionsFor(q, ['a', 'b'], 1).sort()).toEqual(['a', 'b']);
  });
});

describe('helpers', () => {
  it('shuffle keeps all items', () => {
    const xs = [1, 2, 3, 4, 5, 6];
    const s = shuffle(xs, mulberry32(1));
    expect([...s].sort()).toEqual(xs);
    expect(xs).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('hash is deterministic 32 bit', () => {
    expect(hash('q01')).toBe(hash('q01'));
    expect(hash('q01')).not.toBe(hash('q02'));
    expect(hash('abc')).toBeGreaterThanOrEqual(0);
    expect(hash('abc')).toBeLessThan(2 ** 32);
  });

  it('score bands', () => {
    expect(scoreBand(0, 6)).toBe('start');
    expect(scoreBand(2, 6)).toBe('start');
    expect(scoreBand(3, 6)).toBe('good');
    expect(scoreBand(4, 6)).toBe('good');
    expect(scoreBand(5, 6)).toBe('expert');
    expect(scoreBand(6, 6)).toBe('expert');
    expect(scoreBand(0, 0)).toBe('start');
  });

  it('knows three difficulties', () => {
    expect(DIFFICULTIES).toEqual(['easy', 'medium', 'hard']);
  });
});
