import { describe, expect, it } from 'vitest';
import { capitalStackLoss, coupon, expectedLoss, netYield, unitrancheCoupon } from '@/lib/pm';
import {
  CS_DEFAULTS,
  CS_RANGES,
  CS_SCENARIOS,
  coupons,
  elGrid,
  lossSeries,
  makeStack,
  matchScenario,
  MEZZ_PREMIUM,
  MIN_EQUITY,
  NET_YIELD_YEARS,
  piePath,
  rulerTicks,
  scatterOrder,
  spreadLabels,
  stackBlocks,
  stackLosses,
  tranchesOf,
  yieldModel,
} from '@/lib/labs/kapitalstruktur';

const base = makeStack(CS_DEFAULTS.senior, CS_DEFAULTS.mezz);

describe('stack sizes', () => {
  it('defaults are the reference stack 40/20/40', () => {
    expect(base).toEqual({ senior: 0.4, mezz: 0.2, equity: 0.4 });
  });

  it('keeps at least MIN_EQUITY; the slider that did not move gives way', () => {
    expect(makeStack(0.8, 0.4, 'senior')).toEqual({ senior: 0.8, mezz: 0.15, equity: 0.05 });
    expect(makeStack(0.8, 0.4, 'mezz')).toEqual({ senior: 0.55, mezz: 0.4, equity: 0.05 });
    expect(makeStack(2, -1).equity).toBeCloseTo(MIN_EQUITY, 10);
    const s = makeStack(0.3, 0.1);
    expect(s.senior + s.mezz + s.equity).toBeCloseTo(1, 12);
  });

  it('tranches for the core, split or merged', () => {
    expect(tranchesOf(base, false)).toEqual([
      ['Senior', 0.4],
      ['Mezzanine', 0.2],
      ['Equity', 0.4],
    ]);
    const merged = tranchesOf(base, true);
    expect(merged[0]![0]).toBe('Unitranche');
    expect(merged[0]![1]).toBeCloseTo(0.6, 12);
  });
});

describe('loss per tranche', () => {
  it('reproduces the reference: −20 % → Equity 50 %; −50 % → Equity 100 %, Mezz 50 %; −70 % → Senior 25 %', () => {
    expect(stackLosses(base, 0.2)).toMatchObject({ equity: 0.5, mezz: 0, senior: 0 });
    const l50 = stackLosses(base, 0.5);
    expect(l50.equity).toBeCloseTo(1, 12);
    expect(l50.mezz).toBeCloseTo(0.5, 12);
    expect(l50.senior).toBe(0);
    const l70 = stackLosses(base, 0.7);
    expect(l70.mezz).toBeCloseTo(1, 12);
    expect(l70.senior).toBeCloseTo(0.25, 12);
  });

  it('matches capitalStackLoss of the core and fills the unitranche loss', () => {
    for (const d of [0, 0.1, 0.45, 0.65, 0.9]) {
      const l = stackLosses(base, d);
      const core = capitalStackLoss(d);
      expect(l.equity).toBeCloseTo(core.Equity!, 12);
      expect(l.mezz).toBeCloseTo(core.Mezzanine!, 12);
      expect(l.senior).toBeCloseTo(core.Senior!, 12);
    }
    expect(stackLosses(base, 0.7).unitranche).toBeCloseTo(0.5, 12);
    expect(stackLosses(base, 0.3).unitranche).toBe(0);
    expect(stackLosses(base, 0).seniorCushion).toBeCloseTo(0.6, 12);
  });

  it('a mezzanine of size 0 reports 0', () => {
    const s = makeStack(0.6, 0);
    expect(stackLosses(s, 0.5).mezz).toBe(0);
    expect(stackLosses(s, 0.5).senior).toBeCloseTo(0.1 / 0.6, 12);
  });

  it('loss series over 0–90 % (sparklines)', () => {
    const eq = lossSeries(base, 'equity');
    expect(eq).toHaveLength(19);
    expect(eq[0]).toBe(0);
    expect(eq[eq.length - 1]).toBe(1);
    const sn = lossSeries(base, 'senior');
    expect(sn.slice(0, 13).every((v) => v === 0)).toBe(true);
    expect(sn[18]).toBeCloseTo(0.75, 12);
    expect(lossSeries(base, 'unitranche', 0.9, 0.3)).toHaveLength(4);
  });
});

describe('scenarios', () => {
  it('Basis · −20 % · −50 % · −70 %', () => {
    expect(CS_SCENARIOS.map((s) => s.drop)).toEqual([0, 0.2, 0.5, 0.7]);
    for (const s of CS_SCENARIOS) expect(matchScenario(s.drop)).toBe(s.id);
    expect(matchScenario(0.33)).toBeNull();
    expect(matchScenario(CS_DEFAULTS.drop)).toBe('basis');
  });

  it('every scenario lies on the slider grid', () => {
    for (const s of CS_SCENARIOS) {
      const steps = (s.drop - CS_RANGES.drop.min) / CS_RANGES.drop.step;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-9);
    }
  });
});

describe('stack geometry', () => {
  it('equity on top, senior at the bottom, filling the height', () => {
    const b = stackBlocks(base, 0, 10, 100);
    expect(b.map((x) => x.key)).toEqual(['equity', 'mezz', 'senior']);
    expect(b[0]!.y).toBe(10);
    expect(b[1]!.y).toBeCloseTo(50, 10);
    expect(b[2]!.y + b[2]!.h).toBeCloseTo(110, 10);
    expect(b.every((x) => x.lossH === 0)).toBe(true);
  });

  it('the loss eats from the top down', () => {
    const b = stackBlocks(base, 0.5, 0, 200);
    expect(b[0]!.lossH).toBeCloseTo(80, 10);
    expect(b[1]!.lossH).toBeCloseTo(20, 10);
    expect(b[2]!.lossH).toBe(0);
    const all = stackBlocks(base, 1.5, 0, 200);
    expect(all.map((x) => x.lossH)).toEqual(all.map((x) => x.h));
  });

  it('ruler ticks at the attachment points, without duplicates', () => {
    expect(rulerTicks(base)).toEqual([0, 0.4, 0.6, 1]);
    expect(rulerTicks(base, true)).toEqual([0, 0.4, 1]);
    expect(rulerTicks(makeStack(0.6, 0))).toEqual([0, 0.4, 1]);
  });

  it('spreads labels to a minimum gap inside the bounds, keeping the order', () => {
    expect(spreadLabels([], 10, 0, 100)).toEqual([]);
    expect(spreadLabels([50], 10, 0, 100)).toEqual([50]);
    const ys = spreadLabels([40, 42, 44], 20, 0, 200);
    for (let i = 1; i < ys.length; i++)
      expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(20 - 1e-9);
    const low = spreadLabels([95, 98, 99], 20, 0, 100);
    expect(low[2]).toBeLessThanOrEqual(100);
    expect(low[1]! - low[0]!).toBeGreaterThanOrEqual(20 - 1e-9);
    const high = spreadLabels([-30, 1, 2], 20, 0, 100);
    expect(high[0]).toBeGreaterThanOrEqual(0);
    // labels far apart stay where they are
    expect(spreadLabels([10, 60], 20, 0, 100)).toEqual([10, 60]);
  });
});

describe('coupons and yield', () => {
  it('reproduces the reference coupon 3.75 % + 5.25 % = 9.00 % and EL 2 % × 40 % = 0.80 %', () => {
    const y = yieldModel({ ...CS_DEFAULTS, stack: base });
    expect(y.coupon).toBeCloseTo(0.09, 12);
    expect(y.el).toBeCloseTo(0.008, 12);
    expect(y.coupon).toBe(coupon(0.0375, 0.0525));
    expect(y.el).toBe(expectedLoss(0.02, 0.4));
  });

  it('net yield = netYield of the core (fee over five years)', () => {
    const y = yieldModel({ ...CS_DEFAULTS, stack: base });
    expect(y.net).toBeCloseTo(
      netYield({
        base: 0.0375,
        spread: 0.0525,
        upfrontFee: 0.02,
        years: NET_YIELD_YEARS,
        pd: 0.02,
        lgd: 0.4,
      }),
      12,
    );
    expect(y.net).toBeCloseTo(0.086, 12);
    expect(y.feePa).toBeCloseTo(0.004, 12);
  });

  it('mezzanine pays the premium; the unitranche blends by size', () => {
    const c = coupons(0.0375, 0.0525, base);
    expect(c.senior).toBeCloseTo(0.09, 12);
    expect(c.mezz).toBeCloseTo(0.09 + MEZZ_PREMIUM, 12);
    expect(c.unitranche).toBeCloseTo(
      unitrancheCoupon({ size: 0.4, coupon: 0.09 }, { size: 0.2, coupon: 0.13 }),
      12,
    );
    expect(c.unitranche).toBeCloseTo((0.4 * 0.09 + 0.2 * 0.13) / 0.6, 12);
  });

  it('bridge: base → spread → coupon → fee → EL → net, with the blend for a unitranche', () => {
    const split = yieldModel({ ...CS_DEFAULTS, stack: base });
    expect(split.steps.map((s) => s.key)).toEqual(['base', 'spread', 'coupon', 'fee', 'el', 'net']);
    const net = split.steps[split.steps.length - 1]!;
    expect(net.to).toBeCloseTo(split.net, 12);
    const el = split.steps.find((s) => s.key === 'el')!;
    expect(el.from - el.to).toBeCloseTo(split.el, 12);
    // the running total of the bridge ends at the net yield
    expect(el.to).toBeCloseTo(split.net, 12);

    const uni = yieldModel({ ...CS_DEFAULTS, unitranche: true, stack: base });
    expect(uni.steps.map((s) => s.key)).toEqual([
      'base',
      'spread',
      'blend',
      'coupon',
      'fee',
      'el',
      'net',
    ]);
    expect(uni.coupon).toBeCloseTo(uni.coupons.unitranche, 12);
    expect(uni.net).toBeCloseTo(uni.coupon + uni.feePa - uni.el, 12);
    expect(uni.net).toBeGreaterThan(split.net);
  });
});

describe('expected-loss grid', () => {
  it('PD × 200 loans default, each loses LGD', () => {
    const g = elGrid(0.02, 0.4);
    expect(g).toEqual({ n: 200, defaults: 4, lgd: 0.4, lost: 1.6 });
    expect(g.lost / g.n).toBeCloseTo(expectedLoss(0.02, 0.4), 12);
    expect(elGrid(0.005, 1).defaults).toBe(1);
    expect(elGrid(2, 2)).toMatchObject({ defaults: 200, lgd: 1 });
  });

  it('scatter order is a permutation', () => {
    const o = scatterOrder(200);
    expect(new Set(o).size).toBe(200);
    expect(Math.min(...o)).toBe(0);
    expect(Math.max(...o)).toBe(199);
  });

  it('pie slices for the lost share', () => {
    expect(piePath(10, 10, 5, 0)).toBe('');
    expect(piePath(10, 10, 5, 1)).toContain('A5,5 0 1 1');
    expect(piePath(10, 10, 5, 0.25)).toBe('M10,10L10,5A5,5 0 0 1 15.00,10.00Z');
    expect(piePath(10, 10, 5, 0.75)).toContain(' 0 1 1 ');
  });
});
