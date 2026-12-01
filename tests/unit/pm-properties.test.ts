/**
 * Property and edge-case tests for the calculation core (src/lib/pm).
 * Random inputs come from a seeded PRNG so failures are reproducible.
 */
import { describe, expect, it } from 'vitest';
import {
  americanVsEuropean,
  annualize,
  capitalStackLoss,
  chance,
  copyState,
  createState,
  DEFAULT_FUND_PARAMS,
  DEFAULT_TRANCHES,
  denominatorEffect,
  directAlpha,
  distribute,
  dpi,
  EXAMPLE_COMPANY,
  EXAMPLE_FUND,
  EXAMPLE_FUND_SIZE,
  EXAMPLE_VINTAGE,
  exampleFund,
  fundMultiplesSeries,
  gate,
  indexSeries,
  irr,
  ksPme,
  lbo,
  moic,
  mulberry32,
  netYield,
  npv,
  pacing,
  pacingPlan,
  PACING_FUND_PARAMS,
  peakShare,
  pick,
  randInt,
  rcSchedule,
  redemptionWave,
  rvpi,
  secondaryDiscount,
  simulateFund,
  simulateGate,
  singleDealWaterfall,
  solveCommitment,
  subscriptionLine,
  timingCurve,
  timingIrr,
  tvpi,
  uniform,
  unfundedSeries,
  unitrancheCoupon,
  unitVintage,
  vintageNavs,
  type FundParams,
} from '../../src/lib/pm';

const N = 300;

function randomFund(rng: () => number, life = randInt(rng, 8, 15)): FundParams {
  return {
    commitment: uniform(rng, 1e5, 1e7),
    life,
    bow: uniform(rng, 1.5, 4),
    growth: uniform(rng, 0, 0.25),
    rc: rcSchedule(uniform(rng, 0.1, 0.5), uniform(rng, 0.2, 0.6), uniform(rng, 0.3, 0.7), life),
    feeIp: uniform(rng, 0, 0.025),
    feePost: uniform(rng, 0, 0.02),
    investPeriod: randInt(rng, 3, 6),
    hurdle: chance(rng, 0.15) ? 0 : uniform(rng, 0, 0.12),
    carry: uniform(rng, 0.1, 0.3),
    catchUp: pick(rng, [0, 0.5, 0.8, 1]),
  };
}

describe('rng', () => {
  it('is reproducible and in [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });

  it('helpers stay in range', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 200; i++) {
      const k = randInt(rng, 3, 5);
      expect([3, 4, 5]).toContain(k);
      const u = uniform(rng, -2, 2);
      expect(u).toBeGreaterThanOrEqual(-2);
      expect(u).toBeLessThan(2);
      expect(['a', 'b']).toContain(pick(rng, ['a', 'b']));
    }
    expect(() => pick(rng, [])).toThrow(RangeError);
    expect(chance(rng, 1)).toBe(true);
    expect(chance(rng, 0)).toBe(false);
  });
});

describe('irr and npv', () => {
  it('npv(irr) ≈ 0 for random flows with a sign change', () => {
    const rng = mulberry32(1001);
    let checked = 0;
    for (let i = 0; i < N; i++) {
      const n = randInt(rng, 2, 15);
      const cfs = [-uniform(rng, 50, 150)];
      for (let t = 1; t < n; t++) cfs.push(uniform(rng, -20, 60));
      const r = irr(cfs);
      if (r === null) continue;
      const scale = cfs.reduce((s, c) => s + Math.abs(c), 0);
      expect(Math.abs(npv(r, cfs))).toBeLessThan(1e-7 * scale);
      checked++;
    }
    expect(checked).toBeGreaterThan(N / 2);
  });

  it('returns null without sign change', () => {
    expect(irr([-100, -50, -10])).toBeNull();
    expect(irr([100, 50, 10])).toBeNull();
    expect(irr([-100, 50])).toBeCloseTo(-0.5, 12); // root inside the bracket
  });

  it('finds simple roots and mirrors the Python quirk for all-zero flows', () => {
    expect(irr([-100, 110])).toBeCloseTo(0.1, 12);
    expect(irr([-100, 0, 121])).toBeCloseTo(0.1, 12);
    expect(irr([0, 0, 0])).toBe(-0.99);
    expect(irr([], -0.5, 1)).toBe(-0.5);
  });

  it('annualize', () => {
    expect(annualize(2, 1)).toBeCloseTo(1, 12);
    expect(annualize(0, 5)).toBe(-1);
    expect(annualize(-1, 5)).toBe(-1);
    expect(() => annualize(2, 0)).toThrow(RangeError);
  });
});

describe('waterfall', () => {
  it('LP + GP = distributed cash (random states and terms)', () => {
    const rng = mulberry32(2002);
    for (let i = 0; i < N; i++) {
      const st = createState({
        unreturned: uniform(rng, 0, 1e6),
        pref: uniform(rng, 0, 2e5),
        lpProfit: uniform(rng, 0, 5e5),
        gp: uniform(rng, 0, 1e5),
      });
      const before = copyState(st);
      const cash = uniform(rng, 0, 2e6);
      const terms = { carry: uniform(rng, 0.1, 0.3), catchUp: pick(rng, [0, 0.5, 1]) };
      const { lp, gp } = distribute(st, cash, terms);
      expect(lp + gp).toBeCloseTo(cash, 6);
      expect(lp).toBeGreaterThanOrEqual(-1e-9);
      expect(gp).toBeGreaterThanOrEqual(-1e-9);
      // State bookkeeping: capital returned + profit = LP; carry increase = GP.
      const lpBook = before.unreturned - st.unreturned + (st.lpProfit - before.lpProfit);
      expect(lpBook).toBeCloseTo(lp, 6);
      expect(st.gp - before.gp).toBeCloseTo(gp, 6);
    }
  });

  it('single deal: LP + GP = proceeds; GP share ≤ carry; = carry with full catch-up once complete', () => {
    const rng = mulberry32(2003);
    for (let i = 0; i < N; i++) {
      const paidIn = uniform(rng, 1e5, 1e7);
      const m = uniform(rng, 0, 4);
      const years = randInt(rng, 1, 10);
      const hurdle = chance(rng, 0.2) ? 0 : uniform(rng, 0, 0.12);
      const carry = uniform(rng, 0.1, 0.3);
      const cu = pick(rng, [0, 0.5, 1]);
      const w = singleDealWaterfall(paidIn, m, years, hurdle, carry, cu);
      expect(w.lp + w.gp).toBeCloseTo(paidIn * m, 4);
      expect(w.gpShare).toBeLessThanOrEqual(carry + 1e-12);
      const profit = paidIn * m - paidIn;
      if (cu === 1 && profit >= w.prefFull / (1 - carry)) {
        expect(w.gpShare).toBeCloseTo(carry, 10);
      }
      if (cu === 1 && w.hurdleMet) expect(w.gp).toBeGreaterThanOrEqual(0);
    }
  });

  it('hurdle 0: straight split, GP share = carry', () => {
    const w = singleDealWaterfall(1e6, 2, 5, 0, 0.2, 1);
    expect(w.pref).toBe(0);
    expect(w.catchUp).toBe(0);
    expect(w.gpShare).toBeCloseTo(0.2, 12);
    expect(w.hurdleMet).toBe(true);
  });

  it('multiple < 1: GP gets nothing, LP IRR negative, hurdle missed', () => {
    const w = singleDealWaterfall(1e6, 0.6, 5, 0.08, 0.2, 1);
    expect(w.gp).toBe(0);
    expect(w.lp).toBeCloseTo(6e5, 6);
    expect(w.gpShare).toBe(0);
    expect(w.lpIrr).toBeLessThan(0);
    expect(w.hurdleMet).toBe(false);
    expect(singleDealWaterfall(1e6, 0, 5, 0.08, 0.2, 1).lpIrr).toBe(-1);
  });

  it('American vs. European: overrides and the same exit year', () => {
    const base = americanVsEuropean();
    const win = americanVsEuropean({ bOut: 900_000 });
    expect(win.clawback).toBe(0);
    expect(win.europeanGp).toBeGreaterThan(base.europeanGp);
    const loss = americanVsEuropean({ bOut: 0 });
    expect(loss.fundProfit).toBe(0);
    expect(loss.allowed).toBe(0);
    expect(loss.clawback).toBeCloseTo(loss.americanGpYear2, 9);
    expect(loss.europeanGp).toBe(0);
    const same = americanVsEuropean({ aYear: 2, bYear: 2 });
    expect(Object.keys(same.europeanGpByYear)).toEqual(['2']);
    expect(same.europeanGp).toBeCloseTo(60_000, 6);
    expect(same.europeanGp + same.europeanPrefPaid).toBeCloseTo(300_000, 6);
  });
});

describe('fund', () => {
  it('rcSchedule builds [first, second, rest…]', () => {
    expect(rcSchedule(0.25, 0.4, 0.5, 5)).toEqual([0.25, 0.4, 0.5, 0.5, 0.5]);
    expect(rcSchedule(0.25, 0.4, 0.5, 1)).toEqual([0.25]);
    expect(rcSchedule(0.25, 0.4, 0.5, 0)).toEqual([]);
    expect(DEFAULT_FUND_PARAMS.rc).toHaveLength(12);
  });

  it('throws if rc is shorter than life', () => {
    expect(() => simulateFund({ ...EXAMPLE_FUND, life: 13 })).toThrow(RangeError);
  });

  it('random funds: calls ≤ commitment, NAV at the end ≈ 0, cash conservation', () => {
    const rng = mulberry32(3003);
    for (let i = 0; i < N; i++) {
      const p = randomFund(rng);
      const { rows, summary } = simulateFund(p);
      expect(rows).toHaveLength(p.life);
      let calls = 0;
      for (const r of rows) {
        expect(r.call).toBeGreaterThanOrEqual(0);
        calls += r.call;
        // LP + GP = cash distributed after the fee rest.
        expect(r.lpDist + r.gpCarry).toBeLessThanOrEqual(r.distGross + 1e-6);
      }
      expect(calls).toBeLessThanOrEqual(p.commitment * (1 + 1e-12));
      expect(summary.paidIn).toBeCloseTo(calls, 6);
      const last = rows[rows.length - 1]!;
      // At t = life the whole grown NAV is distributed; only this year's investment can remain.
      expect(last.nav).toBeLessThanOrEqual(last.invest + 1e-6);
      expect(last.nav).toBeLessThanOrEqual(last.call + 1e-6);
      expect(summary.fees).toBeCloseTo(last.feesCum, 6);
      expect(summary.carry).toBeCloseTo(last.carryCum, 6);
      expect(summary.lpDistributions - summary.paidIn).toBeCloseTo(last.cumNet, 4);
      expect(last.grossCum).toBeCloseTo(
        summary.grossFlows.reduce((s, x) => s + x, 0),
        4,
      );
    }
  });

  it('full catch-up: fund carry = carry × total profit once the catch-up is complete', () => {
    const rng = mulberry32(3004);
    let checked = 0;
    for (let i = 0; i < N; i++) {
      const p = { ...randomFund(rng), catchUp: 1 };
      const { summary } = simulateFund(p);
      const lpProfit = summary.lpDistributions - summary.paidIn;
      const totalProfit = lpProfit + summary.carry;
      if (summary.carry > 0 && totalProfit > 0) {
        const share = summary.carry / totalProfit;
        expect(share).toBeLessThanOrEqual(p.carry + 1e-9);
        // Catch-up is complete when the split tier was reached: share equals carry.
        if (Math.abs(share - p.carry) < 1e-6) checked++;
      }
    }
    expect(checked).toBeGreaterThan(N / 4);
    // The example fund: 168'435 / (673'742 + 168'435) = 20 %.
    const ex = exampleFund().summary;
    expect(ex.carry / (ex.lpDistributions - ex.paidIn + ex.carry)).toBeCloseTo(0.2, 9);
  });

  it('hurdle 0: carry is exactly carry × profit', () => {
    const { summary } = simulateFund({ ...EXAMPLE_FUND, hurdle: 0 });
    const profit = summary.lpDistributions - summary.paidIn + summary.carry;
    expect(summary.carry / profit).toBeCloseTo(0.2, 9);
  });

  it.each([8, 15])('life %i with rc schedule', (life) => {
    const p = { ...EXAMPLE_FUND, life, rc: rcSchedule(0.25, 1 / 3, 0.5, life) };
    const { rows, summary } = simulateFund(p);
    expect(rows).toHaveLength(life);
    expect(rows[0]!.irr).toBeNull();
    expect(summary.netTvpi).toBeGreaterThan(1);
    // With the example rc pattern the last call (= max NAV left at the end) is < 1 % of commitment.
    expect(rows[life - 1]!.nav / p.commitment).toBeLessThan(0.01);
    expect(summary.trough.value).toBeLessThan(0);
    expect(summary.breakEvenYear).not.toBeNull();
  });

  it('no growth and fees: never breaks even, trough at the end', () => {
    const { summary } = simulateFund({ ...EXAMPLE_FUND, growth: 0 });
    expect(summary.netTvpi).toBeLessThan(1);
    expect(summary.breakEvenYear).toBeNull();
    expect(summary.carry).toBe(0);
  });

  it('nothing called: multiples are 0 instead of NaN', () => {
    const { rows, summary } = simulateFund({
      ...EXAMPLE_FUND,
      rc: Array<number>(12).fill(0),
      feeIp: 0,
      feePost: 0,
    });
    expect(rows[0]!.dpi).toBe(0);
    expect(rows[0]!.tvpi).toBe(0);
    expect(summary.grossMoic).toBe(0);
    expect(simulateFund({ ...EXAMPLE_FUND, life: 0 }).summary.netTvpi).toBe(0);
  });

  it('fee larger than the distribution reduces the NAV', () => {
    const { rows } = simulateFund({ ...EXAMPLE_FUND, feePost: 0.5 });
    const r6 = rows[5]!;
    expect(r6.lpDist).toBe(0);
    expect(r6.nav).toBeLessThan(rows[4]!.nav);
  });
});

describe('LBO', () => {
  it('higher exit multiple → higher MOIC', () => {
    const rng = mulberry32(4004);
    for (let i = 0; i < N; i++) {
      const base = {
        ebitda0: uniform(rng, 5, 100),
        mIn: uniform(rng, 6, 16),
        lev: chance(rng, 0.1) ? 0 : uniform(rng, 0, 8),
        g: uniform(rng, -0.05, 0.2),
        years: randInt(rng, 2, 8),
        paydown: uniform(rng, 0, 0.15),
      };
      const m1 = uniform(rng, 4, 18);
      const m2 = m1 + uniform(rng, 0.1, 4);
      const a = lbo({ ...base, mOut: m1 });
      const b = lbo({ ...base, mOut: m2 });
      expect(b.moic).toBeGreaterThanOrEqual(a.moic);
      if (a.eqT > 0) expect(b.moic).toBeGreaterThan(a.moic);
      if (!a.equityWipedOut) {
        const sum = a.eq0 + a.growth + a.multiple + a.delever;
        expect(sum).toBeCloseTo(a.eqT, 6);
      }
    }
  });

  it('leverage 0: no debt, MOIC = EV multiple', () => {
    const r = lbo({ lev: 0 });
    expect(r.debt0).toBe(0);
    expect(r.debtT).toBe(0);
    expect(r.delever).toBe(0);
    expect(r.moic).toBeCloseTo(r.evT / r.ev0, 12);
    expect(r.bridge.map((s) => s.key)).toEqual([
      'equityIn',
      'growth',
      'multiple',
      'delever',
      'equityOut',
    ]);
  });

  it('wipe-out, leverage cap and warning', () => {
    const r = lbo({ mOut: 3, lev: 8 });
    expect(r.equityWipedOut).toBe(true);
    expect(r.eqT).toBe(0);
    expect(r.moic).toBe(0);
    expect(r.irr).toBe(-1);
    expect(r.leverageWarning).toBe(true);
    expect(lbo({ lev: 12 }).debt0).toBe(9 * 20); // capped at mIn − 1
    expect(lbo(EXAMPLE_COMPANY).moic).toBeCloseTo(lbo().moic, 15);
  });
});

describe('metrics', () => {
  it('multiples helpers', () => {
    expect(dpi(50, 100)).toBe(0.5);
    expect(rvpi(70, 100)).toBe(0.7);
    expect(tvpi(50, 70, 100)).toBeCloseTo(1.2, 12);
    expect(moic(250, 100)).toBe(2.5);
    expect(dpi(1, 0)).toBe(0);
    expect(rvpi(1, 0)).toBe(0);
    expect(tvpi(1, 1, 0)).toBe(0);
    expect(moic(1, 0)).toBe(0);
  });

  it('fundMultiplesSeries: DPI + RVPI = TVPI', () => {
    const series = fundMultiplesSeries(exampleFund().rows);
    expect(series).toHaveLength(12);
    for (const s of series) expect(s.dpi + s.rvpi).toBeCloseTo(s.tvpi, 12);
  });

  it('KS-PME = 1 when the fund earns exactly the index return', () => {
    const idx = indexSeries(0.07, 5);
    expect(idx).toHaveLength(6);
    expect(ksPme([100, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 100 * 1.07 ** 5], 0, idx)).toBeCloseTo(
      1,
      12,
    );
    expect(ksPme([100, 0, 0], [0, 0, 0], 100 * 1.07 ** 2, indexSeries(0.07, 2))).toBeCloseTo(1, 12);
  });

  it('Direct Alpha: 0 at the index return, positive above, sign agrees with KS-PME', () => {
    const idx = indexSeries(0.07, 5);
    const at = directAlpha([100, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 100 * 1.07 ** 5], 0, idx);
    expect(at).toBeCloseTo(0, 9);
    const above = directAlpha([100], [0, 0, 0, 0, 0, 200], 0, idx)!;
    expect(above).toBeGreaterThan(0);
    expect(above).toBeCloseTo(Math.log(2 ** (1 / 5) / 1.07), 9);
    const { rows } = exampleFund();
    const calls = [0, ...rows.map((r) => r.call)];
    const dists = [0, ...rows.map((r) => r.lpDist)];
    const ix = indexSeries(0.07, 12);
    expect(Math.sign(directAlpha(calls, dists, 0, ix)!)).toBe(
      Math.sign(ksPme(calls, dists, 0, ix) - 1),
    );
    expect(directAlpha([100], [10], 0, [1, 1])).toBeNull();
  });

  it('timing: same multiple, longer hold → lower IRR', () => {
    const curve = timingCurve(2, 10);
    expect(curve).toHaveLength(10);
    expect(curve[0]!.irr).toBeCloseTo(1, 12);
    for (let i = 1; i < curve.length; i++) expect(curve[i]!.irr).toBeLessThan(curve[i - 1]!.irr);
    expect(timingIrr(2, 3)).toBeCloseTo(2 ** (1 / 3) - 1, 15);
  });

  it('subscription line: IRR up, multiple down; closed form = bisection IRR', () => {
    const rng = mulberry32(5005);
    for (let i = 0; i < 100; i++) {
      const d = randInt(rng, 0, 2);
      const cost = uniform(rng, 0, 0.08);
      const m = uniform(rng, 1.3, 3);
      const years = randInt(rng, 4, 8);
      const sl = subscriptionLine({ delayYears: d, cost, multiple: m, years });
      const flows = Array<number>(years + 1).fill(0);
      flows[d] = -100 * (1 + cost) ** d;
      flows[years] = 100 * m;
      expect(sl.irrWith).toBeCloseTo(irr(flows)!, 10);
      expect(sl.moicWith).toBeLessThanOrEqual(sl.moicWithout);
      if (d > 0 && cost < sl.irrWithout) expect(sl.irrWith).toBeGreaterThan(sl.irrWithout);
    }
    const half = subscriptionLine({ delayYears: 0.5, cost: 0.05, multiple: 2, years: 5 });
    expect(half.paidIn).toBeCloseTo(Math.sqrt(1.05), 12);
    expect(() => subscriptionLine({ delayYears: 5, cost: 0.05, multiple: 2, years: 5 })).toThrow(
      RangeError,
    );
    expect(() => subscriptionLine({ delayYears: -1, cost: 0.05, multiple: 2, years: 5 })).toThrow(
      RangeError,
    );
  });
});

describe('credit', () => {
  it('losses sum to the EV drop and fill from the bottom', () => {
    const rng = mulberry32(6006);
    for (let i = 0; i < N; i++) {
      const drop = uniform(rng, 0, 1);
      const cs = capitalStackLoss(drop);
      const lossAbs = DEFAULT_TRANCHES.reduce((s, [n, size]) => s + cs[n]! * size, 0);
      expect(lossAbs).toBeCloseTo(drop, 12);
      if (cs.Mezzanine! > 0) expect(cs.Equity).toBeCloseTo(1, 12);
      if (cs.Senior! > 0) expect(cs.Mezzanine).toBeCloseTo(1, 12);
    }
    expect(
      capitalStackLoss(0.1, [
        ['Senior', 0.6],
        ['Mezzanine', 0],
        ['Equity', 0.4],
      ]),
    ).toEqual({
      Equity: 0.25,
      Mezzanine: 0,
      Senior: 0,
    });
  });

  it('net yield and unitranche coupon', () => {
    const y = netYield({
      base: 0.0375,
      spread: 0.0525,
      upfrontFee: 0.02,
      years: 4,
      pd: 0.02,
      lgd: 0.4,
    });
    expect(y).toBeCloseTo(0.09 + 0.005 - 0.008, 12);
    const u = unitrancheCoupon({ size: 0.4, coupon: 0.08 }, { size: 0.2, coupon: 0.12 });
    expect(u).toBeCloseTo((0.4 * 0.08 + 0.2 * 0.12) / 0.6, 12);
    expect(u).toBeGreaterThan(0.08);
    expect(u).toBeLessThan(0.12);
    expect(unitrancheCoupon({ size: 0, coupon: 0.08 }, { size: 0, coupon: 0.12 })).toBe(0);
  });
});

describe('secondaries', () => {
  it('discount raises the return; at par the IRR equals NAV growth', () => {
    const rng = mulberry32(7007);
    for (let i = 0; i < 100; i++) {
      const g = uniform(rng, -0.1, 0.2);
      const years = randInt(rng, 1, 8);
      const price = uniform(rng, 0.6, 0.99);
      const sd = secondaryDiscount(price, g, years);
      expect(sd.irrAtPar).toBeCloseTo(g, 10);
      expect(sd.irr).toBeGreaterThan(sd.irrAtPar);
      expect(sd.moic).toBeCloseTo(sd.proceeds / price, 12);
    }
    expect(secondaryDiscount(1, 0.08, 3).irr).toBeCloseTo(0.08, 12);
  });
});

describe('evergreen', () => {
  it('gate 100 % pays everything; requests 0 give fill 1', () => {
    expect(gate(0.12, 1)).toEqual({ paid: 0.12, fill: 1, queued: 0 });
    expect(gate(0, 0.05).fill).toBe(1);
    const sim = simulateGate({ gatePct: 1, requestsPct: 0.2, quarters: 6 });
    for (const q of sim.quarters) {
      expect(q.queued).toBe(0);
      expect(q.fill).toBe(1);
    }
    expect(sim.summary.finalQueue).toBe(0);
  });

  it('first quarter equals gate(); conservation of requests', () => {
    const sim = simulateGate({ quarters: 1, reservePct: 0 });
    const q1 = sim.quarters[0]!;
    const g = gate();
    expect(q1.paid).toBeCloseTo(g.paid * 100, 12);
    expect(q1.fill).toBeCloseTo(g.fill, 12);
    expect(q1.queued).toBeCloseTo(g.queued * 100, 12);
    expect(q1.fromSales).toBeCloseTo(5, 12);
    expect(sim.summary.firstSaleQuarter).toBe(1);

    const rng = mulberry32(8008);
    for (let i = 0; i < 100; i++) {
      const quarters = randInt(rng, 4, 8);
      const req = Array.from({ length: quarters }, () => uniform(rng, 0, 0.25));
      const s = simulateGate({
        quarters,
        requestsPct: req,
        gatePct: uniform(rng, 0.02, 0.1),
        reservePct: uniform(rng, 0, 0.2),
        navGrowthPerQuarter: uniform(rng, -0.02, 0.03),
      });
      expect(s.quarters).toHaveLength(quarters);
      expect(s.summary.totalPaid + s.summary.finalQueue).toBeCloseTo(s.summary.totalRequested, 9);
      for (const q of s.quarters) {
        expect(q.paid).toBeLessThanOrEqual(q.cap + 1e-12);
        expect(q.fromReserve + q.fromSales).toBeCloseTo(q.paid, 12);
        expect(q.reserve).toBeGreaterThanOrEqual(0);
        expect(q.nav).toBeCloseTo(q.navBefore - q.paid, 9);
      }
    }
  });

  it('a large reserve avoids asset sales; per-quarter arrays repeat the last value', () => {
    const s = simulateGate({ quarters: 4, requestsPct: 0.02, gatePct: 0.05, reservePct: 0.2 });
    expect(s.summary.firstSaleQuarter).toBeNull();
    const arr = simulateGate({ quarters: 3, requestsPct: [0.1], gatePct: [0.05, 0.1] });
    expect(arr.quarters[2]!.newRequests).toBeCloseTo(0.1 * arr.quarters[2]!.navBefore, 12);
    expect(arr.quarters[2]!.cap).toBeCloseTo(0.1 * arr.quarters[2]!.navBefore, 12);
    expect(simulateGate({ quarters: 2, requestsPct: [] }).summary.totalRequested).toBe(0);
  });

  it('redemption wave builds a queue that drains afterwards', () => {
    const wave = redemptionWave();
    expect(wave).toEqual([0.03, 0.2, 0.2, 0.03, 0.03, 0.03, 0.03, 0.03]);
    const s = simulateGate({ quarters: 8, requestsPct: wave, gatePct: 0.05, reservePct: 0.1 });
    const qs = s.quarters;
    expect(qs[2]!.queued).toBeGreaterThan(qs[1]!.queued);
    expect(qs[7]!.queued).toBeLessThan(qs[3]!.queued);
    expect(qs[1]!.fill).toBeLessThan(1);
    expect(redemptionWave({ quarters: 4, from: 1, to: 1, peak: 0.5, base: 0 })).toEqual([
      0.5, 0, 0, 0,
    ]);
  });
});

describe('pacing', () => {
  it('vintages sum to pacing; unfunded commitments are consistent', () => {
    const total = pacing();
    const vint = vintageNavs();
    expect(vint).toHaveLength(6);
    total.forEach((v, i) => {
      const s = vint.reduce((acc, x) => acc + x.nav[i]!, 0);
      expect(s).toBeCloseTo(v, 6);
    });
    const unf = unfundedSeries();
    expect(unf[0]).toBeCloseTo(400_000 * 0.75, 6);
    const unit = unitVintage();
    expect(unit.calls.reduce((a, b) => a + b, 0) + unit.unfunded.at(-1)!).toBeCloseTo(1, 12);
    expect(unf.every((u) => u >= 0)).toBe(true);
  });

  it('pacing with other lives and random parameters stays non-negative', () => {
    const rng = mulberry32(9009);
    for (let i = 0; i < 100; i++) {
      const p = randomFund(rng);
      const out = pacing(uniform(rng, 1e5, 1e6), randInt(rng, 1, 10), randInt(rng, 5, 20), p);
      expect(out.every((v) => v >= -1e-6)).toBe(true);
    }
    expect(() => unitVintage({ ...EXAMPLE_FUND, life: 20 })).toThrow(RangeError);
  });

  it('plan: other assets finance calls; shock raises the share (denominator effect)', () => {
    const base = pacingPlan();
    expect(base).toHaveLength(12);
    for (const y of base) expect(y.total).toBeCloseTo(y.other + y.nav, 6);
    const shocked = pacingPlan({ shockYear: 6 });
    expect(shocked[4]!.share).toBeCloseTo(base[4]!.share, 12);
    expect(shocked[5]!.share).toBeGreaterThan(base[5]!.share);
    expect(shocked[5]!.nav).toBe(base[5]!.nav);
    // Infeasible plan: commitments larger than the portfolio.
    const huge = pacingPlan({ commitPerYear: 1e9, portfolio: 1e6 });
    expect(huge.some((y) => y.other < 0)).toBe(true);
    expect(peakShare(huge)).toBeGreaterThan(1);
    // Private assets growing slower than the rest: total wealth turns negative → share Infinity.
    const negative = pacingPlan({
      commitPerYear: 1e9,
      portfolio: 1e6,
      growthOther: 0.3,
      fund: { ...PACING_FUND_PARAMS, growth: 0 },
    });
    expect(peakShare(negative)).toBe(Infinity);
  });

  it('solveCommitment reaches the target peak share', () => {
    for (const target of [0.05, 0.15, 0.3]) {
      const c = solveCommitment(target, 100e6, 0.05)!;
      expect(c).toBeGreaterThan(0);
      const plan = pacingPlan({ commitPerYear: c, portfolio: 100e6, growthOther: 0.05 });
      expect(peakShare(plan)).toBeCloseTo(target, 6);
    }
    expect(solveCommitment(0, 100e6, 0.05)).toBe(0);
    const withShock = solveCommitment(0.15, 100e6, 0.05, { shockYear: 5 })!;
    expect(withShock).toBeLessThan(solveCommitment(0.15, 100e6, 0.05)!);
    expect(solveCommitment(0.15, 100e6, 0.05, { horizon: 0 })).toBeNull();
  });

  it('denominator effect', () => {
    expect(denominatorEffect(0.2, 0.2)).toBeCloseTo(0.2 / 0.84, 12);
    expect(denominatorEffect(0.2, 0)).toBeCloseTo(0.2, 12);
    expect(denominatorEffect(0.2, 0.3)).toBeGreaterThan(denominatorEffect(0.2, 0.2));
  });
});

describe('example', () => {
  it('matches MASTER_PROMPT §6', () => {
    expect(EXAMPLE_FUND.commitment).toBe(1_000_000);
    expect(EXAMPLE_FUND.rc[1]).toBe(1 / 3);
    expect(EXAMPLE_FUND).toEqual(DEFAULT_FUND_PARAMS);
    expect(EXAMPLE_FUND_SIZE).toBe(1e9);
    expect(EXAMPLE_VINTAGE).toBe(2026);
    expect(Object.isFrozen(EXAMPLE_FUND)).toBe(true);
  });
});
