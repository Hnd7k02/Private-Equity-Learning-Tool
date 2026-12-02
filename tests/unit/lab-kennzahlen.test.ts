import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_INDEX_RATE,
  exampleFund,
  fundKsPme,
  subscriptionLine,
  timingCurve,
} from '@/lib/pm';
import { polylineAt } from '@/lib/chart';
import {
  arcPath,
  exampleMultiples,
  firstYearAtLeast,
  gaugeAngle,
  interimIrr,
  KZ_DEFAULTS,
  KZ_RANGES,
  KZ_TABS,
  LINE_PRESETS,
  matchLinePreset,
  matchRatePreset,
  matchTimingPreset,
  matchYearPreset,
  multiplesYMax,
  parseTab,
  PME_GAUGE,
  pmeBreakEven,
  pmeModel,
  pmeSeries,
  polar,
  RATE_PRESETS,
  snap,
  staggered,
  subLine,
  subLineSeries,
  TIMING_PRESETS,
  timingModel,
  timingYMax,
  YEAR_PRESETS,
} from '@/lib/labs/kennzahlen';

const rows = exampleFund().rows;

describe('tabs and presets', () => {
  it('parses the initial tab', () => {
    for (const tab of KZ_TABS) expect(parseTab(tab)).toBe(tab);
    expect(parseTab(undefined)).toBe('timing');
    expect(parseTab(null)).toBe('timing');
    expect(parseTab('nope')).toBe('timing');
  });

  it('matches presets and only presets', () => {
    for (const p of TIMING_PRESETS) expect(matchTimingPreset(p.multiple, p.years)).toBe(p.id);
    expect(matchTimingPreset(2.1, 3)).toBeNull();
    for (const p of YEAR_PRESETS) expect(matchYearPreset(p.year)).toBe(p.id);
    expect(matchYearPreset(5)).toBeNull();
    for (const p of RATE_PRESETS) expect(matchRatePreset(p.rate)).toBe(p.id);
    expect(matchRatePreset(0.05)).toBeNull();
    for (const p of LINE_PRESETS) expect(matchLinePreset(p.delayMonths, p.cost)).toBe(p.id);
    expect(matchLinePreset(0, 0.08)).toBe('none');
    expect(matchLinePreset(12, 0.06)).toBeNull();
  });

  it('defaults are the reference examples and a preset', () => {
    expect(matchTimingPreset(KZ_DEFAULTS.multiple, KZ_DEFAULTS.years)).toBe('y3');
    expect(matchRatePreset(KZ_DEFAULTS.rate)).toBe('example');
    expect(matchLinePreset(KZ_DEFAULTS.delayMonths, KZ_DEFAULTS.cost)).toBe('ref');
  });

  it('snaps slider values to their step and range', () => {
    expect(snap(0.07000000000000001, KZ_RANGES.rate)).toBe(0.07);
    expect(snap(0.0712, KZ_RANGES.rate)).toBe(0.07);
    expect(snap(99, KZ_RANGES.years)).toBe(10);
    expect(snap(-1, KZ_RANGES.multiple)).toBe(1.2);
    expect(snap(2.04, KZ_RANGES.multiple)).toBe(2);
  });
});

describe('timing', () => {
  it('reproduces the reference: 2.0× in 3 years 25.99 %, in 7 years 10.41 %', () => {
    expect(timingModel(2, 3).irr).toBeCloseTo(0.2599, 4);
    expect(timingModel(2, 7).irr).toBeCloseTo(0.1041, 4);
  });

  it('uses timingCurve of the core for the integer points', () => {
    const m = timingModel(2.4, 5);
    expect(m.points).toEqual(timingCurve(2.4, 10));
    expect(m.profit).toBeCloseTo(140, 10);
    expect(m.proceeds).toBeCloseTo(240, 10);
  });

  it('dense samples hit the integer points, so the dot lies on the drawn line', () => {
    const m = timingModel(2, 3);
    expect(m.xs[0]).toBe(1);
    expect(m.xs[m.xs.length - 1]).toBe(10);
    for (const p of m.points) expect(polylineAt(m.xs, m.ys, p.years)).toBeCloseTo(p.irr, 12);
    // between samples the dot is on the straight segment, never off the line
    const y = polylineAt(m.xs, m.ys, 3.05);
    expect(y).toBeLessThan(m.ys[20]!);
    expect(y).toBeGreaterThan(m.ys[21]!);
  });

  it('IRR axis: 100 % up to 2.0×, then the next nice tick', () => {
    expect(timingYMax(1.2)).toBe(1);
    expect(timingYMax(2)).toBe(1);
    expect(timingYMax(2.4)).toBeGreaterThanOrEqual(1.4);
    expect(timingYMax(3)).toBeGreaterThanOrEqual(2);
    expect(timingYMax(3)).toBeLessThanOrEqual(2.5);
  });
});

describe('DPI · RVPI · TVPI', () => {
  const s = exampleMultiples();

  it('has 12 years and TVPI = DPI + RVPI', () => {
    expect(s).toHaveLength(12);
    for (const p of s) expect(p.tvpi).toBeCloseTo(p.dpi + p.rvpi, 12);
    expect(s[11]!.tvpi).toBeCloseTo(1.674, 3);
    expect(s[11]!.rvpi).toBeCloseTo(0, 6);
  });

  it('finds the year the DPI passes 1.0× (year 8)', () => {
    expect(firstYearAtLeast(s, 'dpi', 1)).toBe(8);
    expect(firstYearAtLeast(s, 'tvpi', 5)).toBeNull();
  });

  it('axis top covers the TVPI and the 1.0× line', () => {
    const top = multiplesYMax(s);
    expect(top).toBeGreaterThanOrEqual(1.674);
    expect(top).toBeLessThanOrEqual(2);
    expect(multiplesYMax([{ t: 1, dpi: 0.2, rvpi: 0.3, tvpi: 0.5 }])).toBeGreaterThanOrEqual(1);
    expect(multiplesYMax([{ t: 1, dpi: 1, rvpi: 0.12, tvpi: 1.12 }])).toBeGreaterThanOrEqual(1.12);
  });

  it('staggers the growth of the bars', () => {
    expect(staggered(0, 0, 12)).toBe(0);
    expect(staggered(1, 11, 12)).toBe(1);
    expect(staggered(0.5, 0, 12)).toBe(1);
    expect(staggered(0.5, 11, 12)).toBe(0);
    expect(staggered(0.4, 3, 1)).toBe(0.4);
    for (let i = 1; i < 12; i++)
      expect(staggered(0.5, i, 12)).toBeLessThanOrEqual(staggered(0.5, i - 1, 12));
  });

  it('interim IRR per year (null in year 1 and for unknown years)', () => {
    expect(interimIrr(rows, 1)).toBeNull();
    expect(interimIrr(rows, 12)).toBeCloseTo(0.1087, 4);
    expect(interimIrr(rows, 99)).toBeNull();
  });
});

describe('PME', () => {
  it('reproduces the reference KS-PME 1.192 at 7 %', () => {
    expect(pmeModel(rows, EXAMPLE_INDEX_RATE).pme).toBeCloseTo(1.192, 3);
  });

  it('fund value / index value equals the KS-PME of the core', () => {
    for (const r of [0, 0.03, 0.07, 0.11, 0.15]) {
      const m = pmeModel(rows, r);
      expect(m.fundValue / m.indexValue).toBeCloseTo(fundKsPme(rows, r), 10);
    }
    // a flat index: KS-PME = TVPI
    expect(pmeModel(rows, 0).pme).toBeCloseTo(exampleFund().summary.netTvpi, 10);
  });

  it('Direct Alpha is positive when the fund wins and negative when it loses', () => {
    expect(pmeModel(rows, 0.07).directAlpha!).toBeGreaterThan(0);
    expect(pmeModel(rows, 0.15).directAlpha!).toBeLessThan(0);
  });

  it('empty fund: no NAV, no Direct Alpha', () => {
    const m = pmeModel([], 0.05);
    expect(m.fundValue).toBe(0);
    expect(m.indexValue).toBe(0);
  });

  it('break-even index return: KS-PME = 1, close to the net IRR', () => {
    const be = pmeBreakEven(rows)!;
    expect(fundKsPme(rows, be)).toBeCloseTo(1, 8);
    expect(be).toBeGreaterThan(0.1);
    expect(be).toBeLessThan(0.12);
    expect(pmeBreakEven(rows, 0, 0.05)).toBeNull();
  });

  it('series over 0–15 % falls monotonically', () => {
    const s = pmeSeries(rows);
    expect(s).toHaveLength(16);
    expect(s[0]!.rate).toBe(0);
    expect(s[15]!.rate).toBe(0.15);
    for (let i = 1; i < s.length; i++) expect(s[i]!.pme).toBeLessThan(s[i - 1]!.pme);
    // the slider range stays inside the gauge
    expect(s[15]!.pme).toBeGreaterThan(PME_GAUGE.min);
    expect(s[0]!.pme).toBeLessThan(PME_GAUGE.max);
  });

  it('gauge geometry: 1.0 at 12 o’clock, clamped ends', () => {
    expect(gaugeAngle(1)).toBeCloseTo(0, 10);
    expect(gaugeAngle(PME_GAUGE.min)).toBe(-90);
    expect(gaugeAngle(PME_GAUGE.max)).toBe(90);
    expect(gaugeAngle(99)).toBe(90);
    expect(gaugeAngle(-1)).toBe(-90);
    expect(gaugeAngle(Number.NaN)).toBe(-90);
    const [x, y] = polar(100, 100, 50, 0);
    expect(x).toBeCloseTo(100, 10);
    expect(y).toBeCloseTo(50, 10);
    const [x2, y2] = polar(100, 100, 50, 90);
    expect(x2).toBeCloseTo(150, 10);
    expect(y2).toBeCloseTo(100, 10);
    expect(arcPath(100, 100, 50, -90, 90)).toBe('M50.00,100.00A50,50 0 0 1 150.00,100.00');
    expect(arcPath(100, 100, 50, -90, 120)).toContain(' 0 1 1 ');
  });
});

describe('subscription line', () => {
  it('reproduces the reference: 1 year at 5 % → 14.87 % → 17.48 %, 2.000× → 1.905×', () => {
    const r = subLine(12, 0.05);
    expect(r.irrWithout).toBeCloseTo(0.1487, 4);
    expect(r.irrWith).toBeCloseTo(0.1748, 4);
    expect(r.moicWithout).toBe(2);
    expect(r.moicWith).toBeCloseTo(1.905, 3);
    expect(r).toEqual(subscriptionLine({ delayYears: 1, cost: 0.05, multiple: 2, years: 5 }));
  });

  it('no bridge, no effect', () => {
    const r = subLine(0, 0.08);
    expect(r.irrWith).toBeCloseTo(r.irrWithout, 12);
    expect(r.moicWith).toBe(r.moicWithout);
  });

  it('series: IRR rises and the multiple falls with the bridge', () => {
    const s = subLineSeries(0.05);
    expect(s).toHaveLength(25);
    for (let i = 1; i < s.length; i++) {
      expect(s[i]!.irrWith).toBeGreaterThan(s[i - 1]!.irrWith);
      expect(s[i]!.moicWith).toBeLessThan(s[i - 1]!.moicWith);
    }
    expect(subLineSeries(0.05, 24, 6).map((q) => q.months)).toEqual([0, 6, 12, 18, 24]);
  });
});
