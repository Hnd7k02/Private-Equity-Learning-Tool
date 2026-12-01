import { describe, expect, it } from 'vitest';
import { ATLAS, GPS, GP_QUIZ, getGp, AXIS_IDS } from '@/data/gp';

describe('GP-Atlas data schema', () => {
  it('has 6 axes, 6 sectors and at least 11 houses with unique ids', () => {
    expect(ATLAS.axes.map((a) => a.id)).toEqual(AXIS_IDS);
    expect(ATLAS.sectors).toHaveLength(6);
    expect(GPS.length).toBeGreaterThanOrEqual(11);
    expect(new Set(GPS.map((g) => g.id)).size).toBe(GPS.length);
    expect(new Set(GPS.map((g) => g.abbr)).size).toBe(GPS.length);
  });

  it.each(GPS.map((g) => [g.id, g] as const))('%s is complete', (_id, g) => {
    expect(g.name.length).toBeGreaterThan(1);
    expect(g.founded).toBeGreaterThan(1800);
    expect(g.founded).toBeLessThan(2027);
    for (const a of AXIS_IDS) {
      expect(g.pos[a]).toBeGreaterThanOrEqual(0);
      expect(g.pos[a]).toBeLessThanOrEqual(100);
    }
    expect(g.heat).toHaveLength(6);
    for (const h of g.heat) expect([0, 1, 2, 3]).toContain(h.level);
    expect(g.aum.source.length).toBeGreaterThan(3);
    expect(g.aum.asOf.length).toBeGreaterThan(3);
    expect(g.deals.length).toBeGreaterThanOrEqual(3);
    for (const d of g.deals) expect(['EXITED', 'CLOSED', 'IPO', 'ANNOUNCED']).toContain(d.s);
    expect(g.watch.length).toBeGreaterThanOrEqual(1);
    expect(g.cue.length).toBeGreaterThan(10);
    const keys = g.fullProfile
      ? (['dna', 'strategies', 'sector', 'sweet', 'archetypes', 'geo', 'playbook'] as const)
      : (['dna', 'sector', 'sweet'] as const);
    for (const k of keys) expect(g.fields[k]?.length ?? 0).toBeGreaterThan(10);
    // listed houses have a ticker, partner-owned ones none
    if (g.listing) expect(g.listing.ticker.length).toBeGreaterThan(0);
  });

  it('quiz references existing houses and has all difficulties', () => {
    expect(GP_QUIZ.length).toBeGreaterThanOrEqual(30);
    const ids = new Set(GPS.map((g) => g.id));
    for (const q of GP_QUIZ) {
      expect(ids.has(q.gp)).toBe(true);
      expect(ids.has(q.notThis.gp)).toBe(true);
      expect(q.notThis.gp).not.toBe(q.gp);
      expect(['easy', 'medium', 'hard']).toContain(q.difficulty);
    }
    expect(new Set(GP_QUIZ.map((q) => q.id)).size).toBe(GP_QUIZ.length);
  });

  it('getGp throws for unknown ids', () => {
    expect(getGp('kkr').name).toBe('KKR');
    expect(() => getGp('nope')).toThrow();
  });
});
