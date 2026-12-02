import { describe, expect, it } from 'vitest';
import { EXAMPLE_FUND, exampleFund } from '@/lib/pm';
import { MINUS, NBSP, fmtMultiple, fmtPct, fmtYear } from '@/lib/format';
import { fmtSignedMoney } from '@/lib/labs/fundchart';
import {
  BRIDGE_MIN,
  FRAME_LENGTH,
  JC_BASE,
  JC_MAX_LIFE,
  JC_RANGES,
  JC_SCENARIOS,
  bridgeAxisMax,
  bridgeTicks,
  curveStats,
  grossToNetBridge,
  jcFrame,
  jcParams,
  jcStory,
  matchScenario,
  packFrame,
  sameInputs,
  secondRate,
  simulateJc,
  unpackFrame,
  viewSeries,
  type JcInputs,
} from '@/lib/labs/jcurve';

const base = simulateJc(JC_BASE);

describe('base scenario = example fund (REFERENCE_VALUES.md §1)', () => {
  it('builds exactly the parameters of EXAMPLE_FUND', () => {
    const p = jcParams(JC_BASE);
    expect(p.rc).toEqual([...EXAMPLE_FUND.rc]);
    expect(p.feeIp).toBe(EXAMPLE_FUND.feeIp);
    expect(p.feePost).toBe(EXAMPLE_FUND.feePost);
    expect(p).toEqual({ ...EXAMPLE_FUND, rc: [...EXAMPLE_FUND.rc] });
  });
  it('shows the reference values: trough J4 −796’324, break-even J8, 1.67×, 10.9 %', () => {
    const s = base.summary;
    expect(s.trough.year).toBe(4);
    expect(s.trough.value).toBeCloseTo(-796_324, -0.3);
    expect(s.breakEvenYear).toBe(8);
    expect(s.netTvpi).toBeCloseTo(1.674, 3);
    expect(s.netIrr!).toBeCloseTo(0.1087, 4);
    expect(s.grossMoic).toBeCloseTo(2.173, 3);
    expect(s.fees).toBeCloseTo(160_206, -0.3);
    expect(s.carry).toBeCloseTo(168_435, -0.3);
    // as the lab shows them
    expect(fmtSignedMoney(s.trough.value)).toBe(`${MINUS}USD${NBSP}796’324`);
    expect(fmtYear(s.breakEvenYear!)).toBe('Jahr 8');
    expect(fmtMultiple(s.netTvpi)).toBe('1.67×');
    expect(fmtPct(s.netIrr!)).toBe(`10.9${NBSP}%`);
    // identical to the cached example fund
    expect(s.netTvpi).toBe(exampleFund().summary.netTvpi);
  });
  it('net view statistics equal the core summary', () => {
    const st = curveStats(viewSeries(base, 'net').cum);
    expect(st).toEqual({
      troughYear: base.summary.trough.year,
      troughValue: base.summary.trough.value,
      breakEvenYear: base.summary.breakEvenYear,
    });
  });
});

describe('inputs and scenarios', () => {
  it('second call rate repeats the first amount', () => {
    expect(secondRate(0.25)).toBe(1 / 3);
    expect(secondRate(0.1)).toBeCloseTo(0.1 / 0.9, 12);
    expect(secondRate(0.5)).toBe(1);
    expect(secondRate(0.6)).toBe(1);
    const r = simulateJc({ ...JC_BASE, first: 0.4 });
    expect(r.rows[1]!.call).toBeCloseTo(r.rows[0]!.call, 6);
  });
  it('scales the post-investment fee with the slider', () => {
    expect(jcParams({ ...JC_BASE, fee: 0.01 }).feePost).toBeCloseTo(0.0075, 12);
    expect(jcParams({ ...JC_BASE, fee: 0 }).feePost).toBe(0);
  });
  it('base values lie on the slider grid and inside the ranges', () => {
    for (const s of JC_SCENARIOS) {
      for (const key of Object.keys(JC_RANGES) as Array<keyof JcInputs>) {
        const rg = JC_RANGES[key];
        const v = s.inputs[key];
        expect(v, `${s.id}.${key}`).toBeGreaterThanOrEqual(rg.min - 1e-12);
        expect(v, `${s.id}.${key}`).toBeLessThanOrEqual(rg.max + 1e-12);
        const steps = (v - rg.min) / rg.step;
        expect(Math.abs(steps - Math.round(steps)), `${s.id}.${key}`).toBeLessThan(1e-6);
      }
    }
    expect(JC_RANGES.life.max).toBe(JC_MAX_LIFE);
  });
  it('recognises scenarios and returns null for anything else', () => {
    for (const s of JC_SCENARIOS) expect(matchScenario({ ...s.inputs })).toBe(s.id);
    expect(matchScenario({ ...JC_BASE, growth: 0.1 })).toBeNull();
    expect(sameInputs(JC_BASE, { ...JC_BASE })).toBe(true);
  });
  it('scenarios tell their story', () => {
    const by = Object.fromEntries(JC_SCENARIOS.map((s) => [s.id, simulateJc(s.inputs)]));
    // fast calls: deeper and earlier trough
    expect(by.fast!.summary.trough.value).toBeLessThan(base.summary.trough.value);
    expect(by.fast!.summary.trough.year).toBeLessThan(4);
    // late exits: break-even later
    expect(by.late!.summary.breakEvenYear!).toBeGreaterThan(8);
    // no fees: higher net TVPI, no fees
    expect(by.nofee!.summary.fees).toBe(0);
    expect(by.nofee!.summary.netTvpi).toBeGreaterThan(base.summary.netTvpi);
    // crisis: no carry, TVPI about 1
    expect(by.crisis!.summary.carry).toBe(0);
    expect(by.crisis!.summary.netTvpi).toBeLessThan(1.1);
  });
});

describe('curveStats and views', () => {
  it('first minimum and first positive year', () => {
    expect(curveStats([-1, -3, -3, 2, 5])).toEqual({
      troughYear: 2,
      troughValue: -3,
      breakEvenYear: 4,
    });
    expect(curveStats([-1, -2])).toEqual({ troughYear: 2, troughValue: -2, breakEvenYear: null });
    expect(curveStats([])).toEqual({ troughYear: 0, troughValue: 0, breakEvenYear: null });
  });
  it('gross view uses invested capital and gross distributions', () => {
    const g = viewSeries(base, 'gross');
    expect(g.out[0]).toBeCloseTo(230_000, 6);
    expect(g.back[1]).toBeCloseTo(base.rows[1]!.distGross, 6);
    expect(g.cum[11]).toBeCloseTo(base.rows[11]!.grossCum, 6);
  });
});

describe('gross-to-net bridge', () => {
  const sum = (steps: ReturnType<typeof grossToNetBridge>) =>
    steps.filter((s) => !s.total).reduce((a, s) => a + s.value, steps[0]!.value);

  it('base: 2.17× − fees 0.16× − fee money 0.17× − carry 0.17× = 1.67×', () => {
    const st = grossToNetBridge(base);
    const by = Object.fromEntries(st.map((s) => [s.id, s]));
    const P = base.summary.paidIn;
    expect(by.gross!.value).toBeCloseTo(2.173, 3);
    expect(by.fees!.value).toBeCloseTo(-base.summary.fees / P, 12);
    expect(by.carry!.value).toBeCloseTo(-base.summary.carry / P, 12);
    expect(by.feeDrag!.value).toBeCloseTo(-0.1703, 4);
    expect(by.navEnd!.visible).toBe(false);
    expect(by.rest!.visible).toBe(false);
    expect(Math.abs(by.rest!.value)).toBeLessThan(1e-9);
    expect(by.net!.value).toBeCloseTo(1.674, 3);
    expect(sum(st)).toBeCloseTo(base.summary.netTvpi, 12);
    // levels chain from step to step
    for (let i = 1; i < st.length - 1; i++) expect(st[i]!.from).toBeCloseTo(st[i - 1]!.to, 12);
    expect(st[st.length - 2]!.to).toBeCloseTo(st[st.length - 1]!.to, 12);
  });

  it('adds up for every scenario and for random inputs', () => {
    const inputs: JcInputs[] = JC_SCENARIOS.map((s) => ({ ...s.inputs }));
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 60; i++) {
      inputs.push({
        first: 0.1 + rnd() * 0.4,
        rest: 0.3 + rnd() * 0.4,
        bow: 1.5 + rnd() * 2.5,
        growth: rnd() * 0.25,
        life: 8 + Math.floor(rnd() * 8),
        fee: rnd() * 0.025,
      });
    }
    for (const inp of inputs) {
      const r = simulateJc(inp);
      const st = grossToNetBridge(r);
      expect(sum(st)).toBeCloseTo(r.summary.netTvpi, 10);
      const by = Object.fromEntries(st.map((s) => [s.id, s]));
      expect(by.fees!.value).toBeLessThanOrEqual(0);
      expect(by.carry!.value).toBeLessThanOrEqual(0);
      expect(by.navEnd!.value).toBeGreaterThanOrEqual(0);
      // the rest is small: only fees taken from the NAV end up there
      expect(Math.abs(by.rest!.value)).toBeLessThan(0.02);
    }
  });

  it('shows the NAV left at the end when calls run to the last year', () => {
    const r = simulateJc({ ...JC_BASE, first: 0.1, rest: 0.3, life: 8, growth: 0 });
    const nav = grossToNetBridge(r).find((s) => s.id === 'navEnd')!;
    expect(nav.visible).toBe(true);
    expect(nav.value).toBeGreaterThan(BRIDGE_MIN);
  });

  it('handles a fund without paid-in capital', () => {
    const r = simulateJc({ ...JC_BASE, first: 0, rest: 0 });
    const st = grossToNetBridge(r);
    expect(st).toHaveLength(7);
    expect(st.every((s) => s.value === 0)).toBe(true);
  });

  it('bridge axis and ticks', () => {
    expect(bridgeAxisMax(grossToNetBridge(base))).toBe(2.5);
    expect(
      bridgeAxisMax([{ id: 'gross', value: 3.2, from: 0, to: 3.2, total: true, visible: true }]),
    ).toBe(3.5);
    expect(bridgeTicks(2.5)).toEqual([0, 0.5, 1, 1.5, 2, 2.5]);
    expect(bridgeTicks(5)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('frames for the morph', () => {
  it('have a fixed length for every life and view', () => {
    for (const life of [8, 12, 15]) {
      for (const view of ['net', 'gross'] as const) {
        const f = jcFrame(simulateJc({ ...JC_BASE, life }), base, view);
        const packed = packFrame(f);
        expect(packed).toHaveLength(FRAME_LENGTH);
        expect(unpackFrame(packed)).toEqual(f);
        expect(f.life).toBe(life);
        expect(f.cum).toHaveLength(JC_MAX_LIFE + 1);
        expect(f.out).toHaveLength(JC_MAX_LIFE);
      }
    }
  });
  it('pad the curve flat and the bars with zeros after the fund end', () => {
    const f = jcFrame(base, base, 'net');
    expect(f.cum[0]).toBe(0);
    expect(f.cum[4]).toBeCloseTo(-796_324, -0.3);
    expect(f.cum[15]).toBe(f.cum[12]);
    expect(f.out[14]).toBe(0);
    expect(f.lo).toBeLessThanOrEqual(-796_324);
    expect(f.hi).toBeGreaterThanOrEqual(673_742);
    expect(f.bridge[0]).toEqual([0, base.summary.grossMoic]);
  });
  it('unpacks short arrays safely', () => {
    const f = unpackFrame([]);
    expect(f.life).toBe(0);
    expect(f.bridge).toHaveLength(7);
    expect(f.bridgeMax).toBe(0);
  });
});

describe('«Was du siehst»', () => {
  it('base: trough, break-even and gross vs. net', () => {
    const s = jcStory(base, base, 'net');
    expect(s.map((l) => l.key)).toEqual(['trough', 'breakEven', 'grossNet']);
  });
  it('crisis: no carry and a comparison with the base', () => {
    const crisis = simulateJc(JC_SCENARIOS.find((s) => s.id === 'crisis')!.inputs);
    const s = jcStory(crisis, base, 'net');
    expect(s.map((l) => l.key)).toContain('noCarry');
    const vs = s.find((l) => l.key === 'vsBase');
    expect(vs && vs.key === 'vsBase' && vs.deeper).toBe(true);
  });
  it('no break-even and a shallower trough', () => {
    const r = simulateJc({ ...JC_BASE, growth: 0, first: 0.1, rest: 0.3 });
    const s = jcStory(r, base, 'net');
    expect(s.map((l) => l.key)).toContain('noBreakEven');
    const flat = simulateJc({ ...JC_BASE, first: 0.1, rest: 0.3, life: 8 });
    const vs = jcStory(flat, base, 'net').find((l) => l.key === 'vsBase');
    expect(vs && vs.key === 'vsBase' && !vs.deeper).toBe(true);
  });
});
