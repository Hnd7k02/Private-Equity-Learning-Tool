import { describe, expect, it } from 'vitest';
import {
  BRIDGE_NARROW,
  HIGH_LEVERAGE,
  LBO_SCENARIOS,
  MORE_LEVERAGE,
  arrayToFrame,
  bridge,
  bridgeDomain,
  bridgeGeometry,
  effectiveLeverage,
  geometryToArray,
  highLeverage,
  largestDriver,
  lboStory,
  leverageCapped,
  matchLboScenario,
  valueCreation,
} from '@/lib/labs/lbo';
import { EXAMPLE_COMPANY, lbo, type LboParams } from '@/lib/pm';

// Tolerances of docs/reference/REFERENCE_VALUES.md: ± 0.01 USD Mio., multiples ± 0.001,
// IRR ± 0.01 percentage points.
const mio = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(0.01);
const mult = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(0.001);
const pct = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(0.0001);

const run = (id: keyof typeof LBO_SCENARIOS) => lbo(LBO_SCENARIOS[id]);

/** A case where the exit value does not cover the debt. */
const WIPED: LboParams = {
  ebitda0: 20,
  mIn: 14,
  lev: 7,
  g: -0.05,
  mOut: 6,
  years: 8,
  paydown: 0,
};

describe('LBO-Labor: base values = REFERENCE_VALUES.md §3', () => {
  it('starts from the example company', () => {
    expect(LBO_SCENARIOS.base).toBe(EXAMPLE_COMPANY);
    expect(LBO_SCENARIOS.base).toMatchObject({
      ebitda0: 20,
      mIn: 10,
      lev: 5,
      g: 0.08,
      mOut: 10,
      years: 5,
      paydown: 0.08,
    });
  });

  it('Basisfall', () => {
    const r = run('base');
    mio(r.ev0, 200);
    mio(r.debt0, 100);
    mio(r.eq0, 100);
    expect(Math.abs(r.ebitdaT - 29.387)).toBeLessThanOrEqual(0.001);
    mio(r.evT, 293.87);
    mio(r.debtT, 60);
    mio(r.eqT, 233.87);
    mio(r.growth, 93.87);
    mio(r.multiple, 0);
    mio(r.delever, 40);
    mult(r.moic, 2.339);
    pct(r.irr, 0.1852);
    expect(r.leverageWarning).toBe(false);
  });

  it('Multiple −2×', () => {
    expect(LBO_SCENARIOS.multipleDown.mOut).toBe(8);
    const r = run('multipleDown');
    mio(r.evT, 235.09);
    mio(r.eqT, 175.09);
    mio(r.growth, 93.87);
    mio(r.multiple, -58.77);
    mio(r.delever, 40);
    mult(r.moic, 1.751);
    pct(r.irr, 0.1185);
  });

  it('Nullwachstum', () => {
    const r = run('noGrowth');
    expect(Math.abs(r.ebitdaT - 20)).toBeLessThanOrEqual(0.001);
    mio(r.evT, 200);
    mio(r.eqT, 140);
    mio(r.growth, 0);
    mio(r.delever, 40);
    mult(r.moic, 1.4);
    pct(r.irr, 0.0696);
  });

  it('Mehr Hebel 6.5×', () => {
    expect(MORE_LEVERAGE).toBe(6.5);
    const r = run('moreLeverage');
    mio(r.debt0, 130);
    mio(r.eq0, 70);
    mio(r.debtT, 78);
    mio(r.eqT, 215.87);
    mio(r.delever, 52);
    mult(r.moic, 3.084);
    pct(r.irr, 0.2526);
    expect(r.leverageWarning).toBe(true);
    expect(highLeverage(r)).toBe(true);
    expect(HIGH_LEVERAGE).toBe(6);
  });

  it('matches scenarios', () => {
    expect(matchLboScenario({ ...EXAMPLE_COMPANY })).toBe('base');
    expect(matchLboScenario({ ...EXAMPLE_COMPANY, mOut: 8 })).toBe('multipleDown');
    expect(matchLboScenario({ ...EXAMPLE_COMPANY, g: 0 })).toBe('noGrowth');
    expect(matchLboScenario({ ...EXAMPLE_COMPANY, lev: 6.5 })).toBe('moreLeverage');
    expect(matchLboScenario({ ...EXAMPLE_COMPANY, years: 6 })).toBeNull();
  });
});

describe('leverage', () => {
  it('reports the cap of the core (equity at least one EBITDA)', () => {
    const p = { ...EXAMPLE_COMPANY, mIn: 6, lev: 7 };
    expect(effectiveLeverage(p)).toBe(5);
    expect(leverageCapped(p)).toBe(true);
    expect(leverageCapped(EXAMPLE_COMPANY)).toBe(false);
    expect(effectiveLeverage(EXAMPLE_COMPANY)).toBe(5);
  });
});

describe('value creation and bridge', () => {
  it('shares of the drivers add up to 1', () => {
    const vc = valueCreation(run('base'));
    mio(vc.total, 133.87);
    expect(vc.shares!.growth).toBeCloseTo(93.87 / 133.87, 3);
    expect(vc.shares!.multiple).toBeCloseTo(0, 9);
    expect(vc.shares!.growth + vc.shares!.multiple + vc.shares!.delever).toBeCloseTo(1, 12);
    const down = valueCreation(run('multipleDown'));
    expect(down.shares!.multiple).toBeLessThan(0);
    expect(down.shares!.growth).toBeGreaterThan(1);
  });

  it('has no shares when nothing is created or equity is wiped out', () => {
    const flat = lbo({ ...EXAMPLE_COMPANY, g: 0, mOut: 8, paydown: 0 });
    expect(valueCreation(flat).total).toBeLessThan(0);
    expect(valueCreation(flat).shares).toBeNull();
    const zero = lbo({ ...EXAMPLE_COMPANY, g: 0, paydown: 0 });
    expect(valueCreation(zero).total).toBeCloseTo(0, 9);
    expect(valueCreation(zero).shares).toBeNull();
    const w = lbo(WIPED);
    expect(w.equityWipedOut).toBe(true);
    expect(valueCreation(w).shares).toBeNull();
  });

  it('chains the bars in USD Mio.', () => {
    const r = run('multipleDown');
    const b = bridge(r, 'abs');
    expect(b.mode).toBe('abs');
    expect(b.gap).toBeNull();
    expect(b.bars.map((x) => x.key)).toEqual([
      'equityIn',
      'growth',
      'multiple',
      'delever',
      'equityOut',
    ]);
    for (let i = 1; i < 4; i++) expect(b.bars[i]!.from).toBe(b.bars[i - 1]!.to);
    mio(b.bars[3]!.to, r.eqT);
    mio(b.bars[2]!.value, -58.77);
    expect(b.bars[4]).toMatchObject({ kind: 'total', from: 0, to: r.eqT, value: r.eqT });
  });

  it('chains the bars as shares up to 100 %', () => {
    const b = bridge(run('base'), 'share');
    expect(b.mode).toBe('share');
    expect(b.bars[0]).toMatchObject({ from: 0, to: 0, value: 0 });
    expect(b.bars[3]!.to).toBeCloseTo(1, 12);
    expect(b.bars[4]).toMatchObject({ from: 0, to: 1, value: 1 });
    for (let i = 2; i < 4; i++) expect(b.bars[i]!.from).toBe(b.bars[i - 1]!.to);
  });

  it('falls back to absolute values and shows the gap when equity is wiped out', () => {
    const r = lbo(WIPED);
    const b = bridge(r, 'share');
    expect(b.mode).toBe('abs');
    expect(b.gap).not.toBeNull();
    expect(b.gap!.from).toBeLessThan(0);
    expect(b.gap!.to).toBe(0);
    expect(b.gap!.from).toBeCloseTo(r.evT - r.debtT, 9);
    expect(b.bars[4]!.to).toBe(0);
  });
});

describe('bridge geometry', () => {
  it('keeps 0 and head room for labels in the domain', () => {
    const [lo, hi] = bridgeDomain(bridge(run('base'), 'abs'));
    expect(lo).toBe(0);
    expect(hi).toBeGreaterThan(233.87);
    const [lo2] = bridgeDomain(bridge(lbo(WIPED), 'abs'));
    expect(lo2).toBeLessThan(lbo(WIPED).evT - lbo(WIPED).debtT);
  });

  it('lays out five bars that fit the width', () => {
    const b = bridge(run('base'), 'abs');
    for (const w of [326, 660]) {
      const g = bridgeGeometry(b, w, (v) => String(v));
      expect(g.narrow).toBe(w < BRIDGE_NARROW);
      expect(g.bars).toHaveLength(5);
      const last = g.bars[4]!;
      expect(last.x + last.w).toBeLessThanOrEqual(g.width);
      expect(g.bars[0]!.x).toBeGreaterThanOrEqual(g.padL);
      for (const bar of g.bars) {
        expect(bar.bottom - bar.top).toBeGreaterThanOrEqual(2 - 1e-9);
        expect(bar.top).toBeGreaterThanOrEqual(g.plotTop);
        expect(bar.bottom).toBeLessThanOrEqual(g.plotBottom + 1e-9);
      }
      expect(g.zeroY).toBeCloseTo(g.y(0), 9);
      expect(g.catY).toBeGreaterThan(g.plotBottom);
    }
    expect(bridgeGeometry(b, 100).width).toBe(280);
  });

  it('gives a zero bar a visible minimum height', () => {
    const g = bridgeGeometry(bridge(run('base'), 'abs'), 660);
    const m = g.bars[2]!; // multiple = 0 in the base case
    expect(m.bottom - m.top).toBeCloseTo(2, 9);
  });

  it('puts labels of falling bars below, unless the plot ends there', () => {
    const g = bridgeGeometry(bridge(run('multipleDown'), 'abs'), 660);
    expect(g.bars.map((b) => b.labelSide)).toEqual(['above', 'above', 'below', 'above', 'above']);
    // growth −5 % and exit at 6.5×: the multiple bar falls almost to 0, the bottom of the plot
    const r = lbo({ ...EXAMPLE_COMPANY, g: -0.05, mOut: 6.5 });
    const b = bridge(r, 'abs');
    expect(b.bars[2]!.to).toBeGreaterThan(0);
    expect(b.bars[2]!.to).toBeLessThan(2);
    const low = bridgeGeometry(b, 660);
    expect(low.bars[2]!.labelSide).toBe('above');
  });

  it('fits the left padding to the widest tick label', () => {
    const b = bridge(run('base'), 'share');
    const narrowTicks = bridgeGeometry(b, 660, () => '1');
    const wideTicks = bridgeGeometry(b, 660, () => '−100\u00a0%');
    expect(narrowTicks.padL).toBe(30);
    expect(wideTicks.padL).toBeGreaterThan(narrowTicks.padL);
    expect(bridgeGeometry(b, 660, () => 'x'.repeat(40)).padL).toBe(64);
  });

  it('places the gap of a wiped-out equity below zero', () => {
    const g = bridgeGeometry(bridge(lbo(WIPED), 'abs'), 660);
    expect(g.gap).not.toBeNull();
    expect(g.gap!.top).toBeCloseTo(g.zeroY, 9);
    expect(g.gap!.bottom).toBeGreaterThan(g.zeroY);
  });

  it('flattens the geometry for the morph and back', () => {
    const g = bridgeGeometry(bridge(lbo(WIPED), 'abs'), 660);
    const a = geometryToArray(g);
    expect(a).toHaveLength(13);
    const f = arrayToFrame(a);
    expect(f.zeroY).toBe(g.zeroY);
    expect(f.bars[3]).toEqual({ top: g.bars[3]!.top, bottom: g.bars[3]!.bottom });
    expect(f.gap).toEqual(g.gap);
    const noGap = geometryToArray(bridgeGeometry(bridge(run('base'), 'abs'), 660));
    expect(noGap[11]).toBe(noGap[0]);
    expect(arrayToFrame([]).bars[0]).toEqual({ top: 0, bottom: 0 });
  });
});

describe('lboStory', () => {
  const keys = (p: LboParams) => lboStory(p, lbo(p)).map((s) => s.key);

  it('follows the lab state', () => {
    expect(keys(EXAMPLE_COMPANY)).toEqual([
      'lbo.story.equity',
      'lbo.story.driverGrowth',
      'lbo.story.multipleFlat',
      'lbo.story.delever',
    ]);
    expect(keys(LBO_SCENARIOS.multipleDown)).toEqual([
      'lbo.story.equity',
      'lbo.story.driverGrowth',
      'lbo.story.multipleDown',
      'lbo.story.delever',
    ]);
    expect(keys(LBO_SCENARIOS.noGrowth)).toEqual([
      'lbo.story.equity',
      'lbo.story.driverDelever',
      'lbo.story.multipleFlat',
      'lbo.story.delever',
    ]);
    expect(keys(LBO_SCENARIOS.moreLeverage)).toContain('lbo.story.highLeverage');
    expect(keys({ ...EXAMPLE_COMPANY, lev: 0 })).toEqual([
      'lbo.story.equity',
      'lbo.story.driverGrowth',
      'lbo.story.multipleFlat',
      'lbo.story.noDebt',
    ]);
    expect(keys(WIPED)).toEqual([
      'lbo.story.wipedOut',
      'lbo.story.multipleDown',
      'lbo.story.highLeverage',
    ]);
  });

  it('names multiple expansion once', () => {
    // expansion is the largest driver: no second sentence about it
    expect(keys({ ...EXAMPLE_COMPANY, g: 0, mOut: 14 })).toEqual([
      'lbo.story.equity',
      'lbo.story.driverMultiple',
      'lbo.story.delever',
    ]);
    // expansion smaller than growth: its own sentence
    expect(keys({ ...EXAMPLE_COMPANY, mOut: 10.5 })).toContain('lbo.story.multipleUp');
  });

  it('formats the numbers with the de-CH helpers', () => {
    const [eq, drv] = lboStory(EXAMPLE_COMPANY, lbo(EXAMPLE_COMPANY));
    expect(eq!.vars).toEqual({
      eq0: 'USD\u00a0100.0\u00a0Mio.',
      eqT: 'USD\u00a0233.9\u00a0Mio.',
      moic: '2.34×',
      irr: '18.5\u00a0%',
      years: '5\u00a0Jahre',
    });
    expect(drv!.vars).toEqual({ value: '+USD\u00a093.9\u00a0Mio.' });
  });

  it('finds the largest positive driver', () => {
    expect(largestDriver(run('base'))).toBe('growth');
    expect(largestDriver(lbo({ ...EXAMPLE_COMPANY, g: -0.05, mOut: 6, paydown: 0 }))).toBeNull();
  });
});
