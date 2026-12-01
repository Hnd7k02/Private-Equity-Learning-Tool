import { describe, expect, it } from 'vitest';
import { DEFAULT_PACING_PLAN, denominatorEffect, pacingPlan, peakShare } from '@/lib/pm';
import {
  BASE_COMMIT_RATE,
  PACING_HORIZON,
  PACING_INITIAL,
  PACING_RANGES,
  PACING_SCENARIOS,
  PACING_SCENARIO_IDS,
  SHOCK_DROP,
  commitOf,
  matchPacingScenario,
  mioValue,
  nearestYear,
  pacingSummary,
  pacingText,
  planOf,
  shockInfo,
  solveRate,
  targetStatus,
  tipLeft,
  vintageStacks,
  type PacingLabState,
} from '@/lib/labs/pacing';
import { pacing } from '@/i18n/dict/pacing';

const init = (patch: Partial<PacingLabState> = {}): PacingLabState => ({
  ...PACING_INITIAL,
  ...patch,
});

describe('pacing state and plan', () => {
  it('starts from DEFAULT_PACING_PLAN: USD 100 Mio., USD 4 Mio. per year, 5 % growth', () => {
    const s = init();
    expect(s.portfolio).toBe(DEFAULT_PACING_PLAN.portfolio);
    expect(commitOf(s)).toBeCloseTo(DEFAULT_PACING_PLAN.commitPerYear, 6);
    expect(s.growth).toBe(DEFAULT_PACING_PLAN.growthOther);
    expect(s.shock).toBe(false);
    expect(planOf(s)).toEqual(pacingPlan());
    expect(PACING_HORIZON).toBe(12);
    expect(SHOCK_DROP).toBe(0.2);
  });

  it('the share does not depend on the portfolio size (the model scales)', () => {
    const a = planOf(init());
    const b = planOf(init({ portfolio: 350_000_000 }));
    a.forEach((y, i) => expect(b[i]!.share).toBeCloseTo(y.share, 12));
    expect(b[5]!.nav).toBeCloseTo(a[5]!.nav * 3.5, 4);
  });

  it('stacks the vintages from year 0 up to the programme NAV', () => {
    const s = init();
    const stacks = vintageStacks(s);
    const plan = planOf(s);
    expect(stacks).toHaveLength(PACING_HORIZON);
    for (const row of stacks) {
      expect(row).toHaveLength(PACING_HORIZON + 1);
      expect(row[0]).toBe(0);
    }
    const topRow = stacks[stacks.length - 1]!;
    plan.forEach((y) => expect(topRow[y.year]).toBeCloseTo(y.nav, 6));
    for (let v = 1; v < stacks.length; v++) {
      stacks[v]!.forEach((x, t) => expect(x).toBeGreaterThanOrEqual(stacks[v - 1]![t]! - 1e-9));
    }
  });

  it('summary of the basis: peak 16.8 % in year 8, 14.3 % in year 12, USD 7 Mio. open', () => {
    const s = init();
    const sum = pacingSummary(s, planOf(s));
    expect(sum.peakShare).toBeCloseTo(0.1682, 3);
    expect(sum.peakYear).toBe(8);
    expect(sum.lastYear).toBe(12);
    expect(sum.lastShare).toBeCloseTo(0.1426, 3);
    expect(sum.peakUnfunded).toBeCloseTo(7_000_000, -4);
    expect(sum.peakUnfundedYear).toBe(12);
    expect(sum.peakNav).toBeCloseTo(29_000_000, -5);
    expect(sum.commit).toBeCloseTo(4_000_000, 6);
    expect(sum.gap).toBeCloseTo(sum.peakShare - 0.15, 12);
  });
});

describe('pacing scenarios', () => {
  it('overcommitment doubles, too cautious halves the commitment', () => {
    expect(PACING_SCENARIOS.basis.commitRate).toBeCloseTo(BASE_COMMIT_RATE, 12);
    expect(PACING_SCENARIOS.over.commitRate).toBeCloseTo(2 * BASE_COMMIT_RATE, 12);
    expect(PACING_SCENARIOS.vorsichtig.commitRate).toBeCloseTo(BASE_COMMIT_RATE / 2, 12);
    expect(PACING_SCENARIOS.korrektur.shock).toBe(true);
  });

  it('matches every scenario, ignores the portfolio size and an unused shock year', () => {
    for (const id of PACING_SCENARIO_IDS) {
      expect(matchPacingScenario(init({ ...PACING_SCENARIOS[id] }))).toBe(id);
      expect(matchPacingScenario(init({ ...PACING_SCENARIOS[id], portfolio: 20_000_000 }))).toBe(
        id,
      );
    }
    expect(matchPacingScenario(init({ shockYear: 3 }))).toBe('basis');
    expect(matchPacingScenario(init({ shock: true, shockYear: 3 }))).toBeNull();
    expect(matchPacingScenario(init({ target: 0.2 }))).toBeNull();
  });

  it('every scenario lies inside the slider ranges', () => {
    for (const id of PACING_SCENARIO_IDS) {
      const c = PACING_SCENARIOS[id];
      expect(c.commitRate).toBeGreaterThanOrEqual(PACING_RANGES.commitRate.min);
      expect(c.commitRate).toBeLessThanOrEqual(PACING_RANGES.commitRate.max);
      expect(c.target).toBeGreaterThanOrEqual(PACING_RANGES.target.min);
      expect(c.target).toBeLessThanOrEqual(PACING_RANGES.target.max);
    }
  });
});

describe('denominator effect', () => {
  it('no correction, no shock info', () => {
    expect(shockInfo(init())).toBeNull();
  });

  it('the share jumps in the year of the correction although the NAV is unchanged', () => {
    const s = init({ shock: true, shockYear: 6 });
    const sh = shockInfo(s)!;
    const withS = planOf(s);
    const without = planOf(s, false);
    expect(sh.year).toBe(6);
    expect(withS[5]!.nav).toBeCloseTo(without[5]!.nav, 6);
    expect(sh.shareWith).toBeCloseTo(withS[5]!.share, 12);
    expect(sh.shareWithout).toBeCloseTo(without[5]!.share, 12);
    expect(sh.jump).toBeGreaterThan(0.025);
    expect(sh.shareBefore).toBeCloseTo(withS[4]!.share, 12);
    expect(sh.formula).toBeCloseTo(denominatorEffect(without[5]!.share, 0.2), 12);
    expect(sh.peakWith).toBeGreaterThan(sh.peakWithout);
    expect(sh.peakWithout).toBeCloseTo(peakShare(without), 12);
  });

  it('a correction in year 1 has no year before', () => {
    expect(shockInfo(init({ shock: true, shockYear: 1 }))!.shareBefore).toBe(0);
  });
});

describe('solver', () => {
  it('solves the commitment whose peak share hits the target', () => {
    const s = init();
    const rate = solveRate(s)!;
    expect(rate).toBeGreaterThan(0.03);
    expect(rate).toBeLessThan(BASE_COMMIT_RATE);
    const sum = pacingSummary(s, planOf({ ...s, commitRate: rate }));
    expect(sum.peakShare).toBeCloseTo(0.15, 6);
    expect(targetStatus(sum.peakShare, s.target)).toBe('on');
  });

  it('every target in the slider range is reachable', () => {
    for (const growth of [PACING_RANGES.growth.min, PACING_RANGES.growth.max]) {
      for (const target of [PACING_RANGES.target.min, PACING_RANGES.target.max]) {
        const r = solveRate(init({ target, growth }));
        expect(r).not.toBeNull();
        expect(r!).toBeLessThanOrEqual(PACING_RANGES.commitRate.max);
      }
    }
  });

  it('returns null beyond the slider and the minimum for a zero target', () => {
    expect(solveRate(init({ target: 0.9 }))).toBeNull();
    expect(solveRate(init({ target: 0 }))).toBe(PACING_RANGES.commitRate.min);
  });
});

describe('pacing text', () => {
  const keys = (s: PacingLabState) => pacingText(s, planOf(s)).map((l) => l.key);

  it('over, under, on target and the correction', () => {
    expect(keys(init())).toEqual(['pc.see.over', 'pc.see.ramp', 'pc.see.shockHint']);
    expect(keys(init({ ...PACING_SCENARIOS.vorsichtig }))[0]).toBe('pc.see.under');
    const on = init();
    on.commitRate = solveRate(on)!;
    expect(keys(on)[0]).toBe('pc.see.on');
    expect(keys(init({ ...PACING_SCENARIOS.korrektur }))).toEqual([
      'pc.see.overShock',
      'pc.see.ramp',
      'pc.see.shock',
    ]);
    // a correction that keeps the peak under the target
    expect(keys(init({ ...PACING_SCENARIOS.vorsichtig, shock: true }))[0]).toBe('pc.see.under');
  });

  it('fills the numbers with the format helpers', () => {
    const lines = pacingText(init(), planOf(init()));
    expect(lines[0]!.vars).toEqual({
      peak: '16.8\u00a0%',
      year: 'Jahr 8',
      target: '15.0\u00a0%',
      commit: 'USD\u00a04.0\u00a0Mio.',
    });
    expect(lines[1]!.vars).toEqual({ unfunded: 'USD\u00a07.0\u00a0Mio.', year: 'Jahr 12' });
    expect(lines[2]!.vars).toEqual({ drop: '−20\u00a0%' });
    const sh = pacingText(init({ shock: true }), planOf(init({ shock: true })));
    expect(sh[2]!.vars).toMatchObject({ year: 'Jahr 6', drop: '−20\u00a0%' });
    expect(sh[2]!.vars!.jump).toMatch(/^\+\d+\.\d\u00a0Pp\.$/);
    expect(sh[0]!.vars).toMatchObject({ peak: '20.2\u00a0%', without: '16.8\u00a0%' });
  });

  it('every text key exists in the dictionary', () => {
    for (const s of [
      init(),
      init({ ...PACING_SCENARIOS.vorsichtig }),
      init({ ...PACING_SCENARIOS.korrektur }),
    ]) {
      for (const l of pacingText(s, planOf(s))) expect(pacing.de[l.key]).toBeTruthy();
    }
  });
});

describe('helpers', () => {
  it('targetStatus uses half a percentage point of tolerance', () => {
    expect(targetStatus(0.16, 0.15)).toBe('over');
    expect(targetStatus(0.14, 0.15)).toBe('under');
    expect(targetStatus(0.153, 0.15)).toBe('on');
  });

  it('mioValue shows millions with one or two decimals', () => {
    expect(mioValue(4_000_000)).toBe('4.0');
    expect(mioValue(400_000)).toBe('0.40');
    expect(mioValue(12_345_678)).toBe('12.3');
  });
});

describe('year read-out', () => {
  it('nearestYear rounds and clamps', () => {
    expect(nearestYear(100, 100, 340, 12)).toBe(1);
    expect(nearestYear(220, 100, 340, 12)).toBe(6);
    expect(nearestYear(226, 100, 340, 12)).toBe(6);
    expect(nearestYear(500, 100, 340, 12)).toBe(12);
    expect(nearestYear(130, 100, 340, 12, 0)).toBe(2);
    expect(nearestYear(50, 100, 100, 12)).toBe(1);
  });

  it('tipLeft flips to the left near the right edge', () => {
    expect(tipLeft(100, 120, 40, 600)).toBe(112);
    expect(tipLeft(560, 120, 40, 600)).toBe(428);
    expect(tipLeft(100, 500, 40, 520)).toBe(40);
  });
});
