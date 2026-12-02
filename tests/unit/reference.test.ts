/**
 * Every value of docs/reference/REFERENCE_VALUES.md with the tolerances stated there:
 * amounts ± 1 USD (fund) / ± 0.01 USD m (LBO), multiples ± 0.001, IRR ± 0.01 pp,
 * shares ± 0.01 pp.
 */
import { describe, expect, it } from 'vitest';
import {
  americanVsEuropean,
  capitalStackLoss,
  coupon,
  EXAMPLE_FUND,
  EXAMPLE_INDEX_RATE,
  exampleFund,
  expectedLoss,
  gate,
  indexSeries,
  irr,
  ksPme,
  lbo,
  pacing,
  secondaryDiscount,
  simulateFund,
  singleDealWaterfall,
  subscriptionLine,
  timingExamples,
  fundKsPme,
  type LboParams,
} from '../../src/lib/pm';

const USD = 1;
const USD_M = 0.01;
const MULT = 0.001;
const PP = 0.0001; // 0.01 percentage points as a decimal

function near(actual: number | null | undefined, expected: number, tol: number, label = ''): void {
  expect(actual, label).not.toBeNull();
  expect(actual, label).not.toBeUndefined();
  const diff = Math.abs((actual as number) - expected);
  expect(diff, `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(tol);
}

// Section 1: example fund table.
// t, call, fee, invest, distGross, lpDist, gpCarry, nav, netNav, cumNet, dpi, rvpi, tvpi, irr (%)
type FundRowRef = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number | null,
];
const FUND_TABLE: FundRowRef[] = [
  [1, 250000, 20000, 230000, 0, 0, 0, 230000, 230000, -250000, 0.0, 0.92, 0.92, null],
  [2, 250000, 20000, 230000, 3013, 3013, 0, 492637, 492637, -496987, 0.006, 0.985, 0.991, -1.74],
  [3, 250000, 20000, 230000, 17781, 17781, 0, 781215, 781215, -729206, 0.028, 1.042, 1.069, 6.81],
  [4, 125000, 20000, 105000, 57883, 57883, 0, 949421, 920928, -796324, 0.09, 1.052, 1.142, 8.0],
  [5, 62500, 20000, 42500, 122889, 122889, 0, 1016192, 960141, -735935, 0.215, 1.024, 1.239, 8.95],
  [6, 31250, 15243, 16007, 207483, 207483, 0, 982226, 897721, -559702, 0.422, 0.927, 1.349, 9.65],
  [7, 15625, 14733, 892, 294839, 294839, 0, 840523, 728516, -280487, 0.715, 0.74, 1.455, 10.09],
  [8, 7812, 12608, 0, 352293, 347497, 0, 618512, 482970, 59197, 1.06, 0.487, 1.546, 10.39],
  [9, 3906, 9278, 0, 348003, 342632, 0, 366378, 213518, 397923, 1.399, 0.214, 1.614, 10.63],
  [10, 1953, 5496, 0, 268261, 132581, 132138, 154905, 123924, 528551, 1.53, 0.124, 1.654, 10.83],
  [11, 977, 2324, 0, 143938, 114268, 28323, 34977, 27982, 641843, 1.642, 0.028, 1.67, 10.87],
  [12, 488, 525, 0, 40399, 32387, 7975, 0, 0, 673742, 1.674, 0.0, 1.674, 10.87],
];

describe('1 example fund (Takahashi-Alexander, fees, European waterfall)', () => {
  const { rows, summary } = exampleFund();

  it('has 12 rows', () => {
    expect(rows).toHaveLength(12);
  });

  describe.each(FUND_TABLE)('year %i', (...ref) => {
    const [t, call, fee, invest, distGross, lpDist, gpCarry, nav, netNav, cumNet, dpi, rvpi, tvpi] =
      ref;
    const irrPct = ref[13];
    const r = rows[t - 1]!;
    it('amounts ± 1 USD', () => {
      expect(r.t).toBe(t);
      near(r.call, call, USD, 'call');
      near(r.fee, fee, USD, 'fee');
      near(r.invest, invest, USD, 'invest');
      near(r.distGross, distGross, USD, 'distGross');
      near(r.lpDist, lpDist, USD, 'lpDist');
      near(r.gpCarry, gpCarry, USD, 'gpCarry');
      near(r.nav, nav, USD, 'nav');
      near(r.netNav, netNav, USD, 'netNav');
      near(r.cumNet, cumNet, USD, 'cumNet');
    });
    it('multiples ± 0.001', () => {
      near(r.dpi, dpi, MULT, 'dpi');
      near(r.rvpi, rvpi, MULT, 'rvpi');
      near(r.tvpi, tvpi, MULT, 'tvpi');
    });
    it('IRR ± 0.01 pp', () => {
      if (irrPct === null) expect(r.irr).toBeNull();
      else near(r.irr, irrPct / 100, PP, 'irr');
    });
  });

  it('J-curve trough in year 4 at −796’324, break-even in year 8', () => {
    expect(summary.trough.year).toBe(4);
    near(summary.trough.value, -796324, USD, 'trough');
    expect(summary.breakEvenYear).toBe(8);
  });

  it('gross MOIC 2.173x, gross IRR 15.50 %, net TVPI 1.674x, net IRR 10.87 %', () => {
    near(summary.grossMoic, 2.173, MULT, 'grossMoic');
    near(summary.grossIrr, 0.155, PP, 'grossIrr');
    near(summary.netTvpi, 1.674, MULT, 'netTvpi');
    near(summary.netIrr, 0.1087, PP, 'netIrr');
  });

  it('fees 160’206 and carry 168’435', () => {
    near(summary.fees, 160206, USD, 'fees');
    near(summary.carry, 168435, USD, 'carry');
  });

  it('KS-PME against the 7 % example index is 1.192', () => {
    const idx = indexSeries(EXAMPLE_INDEX_RATE, EXAMPLE_FUND.life);
    const calls = [0, ...rows.map((r) => r.call)];
    const dists = [0, ...rows.map((r) => r.lpDist)];
    near(ksPme(calls, dists, 0, idx), 1.192, MULT, 'ksPme');
    near(fundKsPme(rows, EXAMPLE_INDEX_RATE), 1.192, MULT, 'fundKsPme');
  });

  it('exampleFund() equals simulateFund(EXAMPLE_FUND) and is memoised', () => {
    expect(exampleFund()).toBe(exampleFund());
    expect(simulateFund(EXAMPLE_FUND).summary.netTvpi).toBe(summary.netTvpi);
  });
});

// Section 2: waterfall calculator, one deal of USD 1'000'000.
interface WaterfallRef {
  label: string;
  args: [number, number, number, number, number];
  roc: number;
  pref: number;
  gpCatchUp: number;
  lpCatchUp: number;
  lpSplit: number;
  gpSplit: number;
  lp: number;
  lpMoic: number;
  lpIrrPct: number;
  gp: number;
  gpSharePct: number;
  hurdleMet: boolean;
}
const WATERFALL: WaterfallRef[] = [
  {
    label: 'base 2.00x, 5 y, 8 %, 20 %, catch-up 100 %',
    args: [2.0, 5, 0.08, 0.2, 1.0],
    roc: 1000000,
    pref: 469328,
    gpCatchUp: 117332,
    lpCatchUp: 0,
    lpSplit: 330672,
    gpSplit: 82668,
    lp: 1800000,
    lpMoic: 1.8,
    lpIrrPct: 12.47,
    gp: 200000,
    gpSharePct: 20.0,
    hurdleMet: true,
  },
  {
    label: 'catch-up 50 %',
    args: [2.0, 5, 0.08, 0.2, 0.5],
    roc: 1000000,
    pref: 469328,
    gpCatchUp: 156443,
    lpCatchUp: 156443,
    lpSplit: 174229,
    gpSplit: 43557,
    lp: 1800000,
    lpMoic: 1.8,
    lpIrrPct: 12.47,
    gp: 200000,
    gpSharePct: 20.0,
    hurdleMet: true,
  },
  {
    label: 'no catch-up',
    args: [2.0, 5, 0.08, 0.2, 0.0],
    roc: 1000000,
    pref: 469328,
    gpCatchUp: 0,
    lpCatchUp: 0,
    lpSplit: 424538,
    gpSplit: 106134,
    lp: 1893866,
    lpMoic: 1.894,
    lpIrrPct: 13.62,
    gp: 106134,
    gpSharePct: 10.61,
    hurdleMet: true,
  },
  {
    label: 'gross 1.30x (hurdle missed)',
    args: [1.3, 5, 0.08, 0.2, 1.0],
    roc: 1000000,
    pref: 300000,
    gpCatchUp: 0,
    lpCatchUp: 0,
    lpSplit: 0,
    gpSplit: 0,
    lp: 1300000,
    lpMoic: 1.3,
    lpIrrPct: 5.39,
    gp: 0,
    gpSharePct: 0,
    hurdleMet: false,
  },
  {
    label: 'gross 3.00x',
    args: [3.0, 5, 0.08, 0.2, 1.0],
    roc: 1000000,
    pref: 469328,
    gpCatchUp: 117332,
    lpCatchUp: 0,
    lpSplit: 1130672,
    gpSplit: 282668,
    lp: 2600000,
    lpMoic: 2.6,
    lpIrrPct: 21.06,
    gp: 400000,
    gpSharePct: 20.0,
    hurdleMet: true,
  },
];

describe('2 waterfall calculator (one deal, USD 1’000’000)', () => {
  it.each(WATERFALL)('$label', (ref) => {
    const w = singleDealWaterfall(1_000_000, ...ref.args);
    near(w.roc, ref.roc, USD, 'roc');
    near(w.pref, ref.pref, USD, 'pref');
    near(w.prefFull, 469328, USD, 'prefFull');
    near(w.gpCatchUp, ref.gpCatchUp, USD, 'gpCatchUp');
    near(w.lpCatchUp, ref.lpCatchUp, USD, 'lpCatchUp');
    near(w.catchUp, ref.gpCatchUp + ref.lpCatchUp, 2 * USD, 'catchUp');
    near(w.lpSplit, ref.lpSplit, USD, 'lpSplit');
    near(w.gpSplit, ref.gpSplit, USD, 'gpSplit');
    near(w.lp, ref.lp, USD, 'lp');
    near(w.gp, ref.gp, USD, 'gp');
    near(w.lpMoic, ref.lpMoic, MULT, 'lpMoic');
    near(w.lpIrr, ref.lpIrrPct / 100, PP, 'lpIrr');
    near(w.gpShare, ref.gpSharePct / 100, PP, 'gpShare');
    expect(w.hurdleMet).toBe(ref.hurdleMet);
  });

  it('American vs. European (two deals)', () => {
    const ae = americanVsEuropean();
    near(ae.americanGpYear2, 100000, USD, 'americanGpYear2');
    near(ae.fundProfit, 300000, USD, 'fundProfit');
    near(ae.allowed, 60000, USD, 'allowed');
    near(ae.clawback, 40000, USD, 'clawback');
    near(ae.europeanGp, 60000, USD, 'europeanGp');
    expect(Object.keys(ae.europeanGpByYear)).toEqual(['5']);
    near(ae.europeanGpByYear[5], 60000, USD, 'europeanGpByYear[5]');
    near(ae.europeanPrefPaid, 240000, USD, 'europeanPrefPaid');
  });
});

// Section 3: LBO (USD m).
interface LboRef {
  label: string;
  params: Partial<LboParams>;
  ev0: number;
  debt0: number;
  eq0: number;
  ebitdaT: number;
  evT: number;
  debtT: number;
  eqT: number;
  growth: number;
  multiple: number;
  delever: number;
  moic: number;
  irrPct: number;
}
const LBO: LboRef[] = [
  {
    label: 'base case',
    params: {},
    ev0: 200,
    debt0: 100,
    eq0: 100,
    ebitdaT: 29.387,
    evT: 293.87,
    debtT: 60,
    eqT: 233.87,
    growth: 93.87,
    multiple: 0,
    delever: 40,
    moic: 2.339,
    irrPct: 18.52,
  },
  {
    label: 'multiple −2x',
    params: { mOut: 8 },
    ev0: 200,
    debt0: 100,
    eq0: 100,
    ebitdaT: 29.387,
    evT: 235.09,
    debtT: 60,
    eqT: 175.09,
    growth: 93.87,
    multiple: -58.77,
    delever: 40,
    moic: 1.751,
    irrPct: 11.85,
  },
  {
    label: 'zero growth',
    params: { g: 0 },
    ev0: 200,
    debt0: 100,
    eq0: 100,
    ebitdaT: 20,
    evT: 200,
    debtT: 60,
    eqT: 140,
    growth: 0,
    multiple: 0,
    delever: 40,
    moic: 1.4,
    irrPct: 6.96,
  },
  {
    label: 'more leverage 6.5x',
    params: { lev: 6.5 },
    ev0: 200,
    debt0: 130,
    eq0: 70,
    ebitdaT: 29.387,
    evT: 293.87,
    debtT: 78,
    eqT: 215.87,
    growth: 93.87,
    multiple: 0,
    delever: 52,
    moic: 3.084,
    irrPct: 25.26,
  },
];

describe('3 LBO (USD m)', () => {
  it.each(LBO)('$label', (ref) => {
    const r = lbo(ref.params);
    near(r.ev0, ref.ev0, USD_M, 'ev0');
    near(r.debt0, ref.debt0, USD_M, 'debt0');
    near(r.eq0, ref.eq0, USD_M, 'eq0');
    near(r.ebitdaT, ref.ebitdaT, USD_M, 'ebitdaT');
    near(r.evT, ref.evT, USD_M, 'evT');
    near(r.debtT, ref.debtT, USD_M, 'debtT');
    near(r.eqT, ref.eqT, USD_M, 'eqT');
    near(r.growth, ref.growth, USD_M, 'growth');
    near(r.multiple, ref.multiple, USD_M, 'multiple');
    near(r.delever, ref.delever, USD_M, 'delever');
    near(r.moic, ref.moic, MULT, 'moic');
    near(r.irr, ref.irrPct / 100, PP, 'irr');
    expect(r.leverageWarning).toBe((ref.params.lev ?? 5) > 6);
  });
});

describe('4 metrics', () => {
  it('2.0x in 3 years: IRR 25.99 %; in 7 years: 10.41 %', () => {
    const te = timingExamples();
    near(te.irr2x3y, 0.2599, PP, 'irr2x3y');
    near(te.irr2x7y, 0.1041, PP, 'irr2x7y');
  });

  it('subscription line: without 14.87 % (2.000x), with 1 year bridge at 5 %: 17.48 % (1.905x)', () => {
    const te = timingExamples();
    near(te.irrNoLine, 0.1487, PP, 'irrNoLine');
    near(te.irrWithLine, 0.1748, PP, 'irrWithLine');
    near(te.moicWithLine, 1.905, MULT, 'moicWithLine');
    const sl = subscriptionLine({ delayYears: 1, cost: 0.05, multiple: 2, years: 5 });
    near(sl.irrWithout, 0.1487, PP, 'irrWithout');
    near(sl.moicWithout, 2.0, MULT, 'moicWithout');
    near(sl.irrWith, 0.1748, PP, 'irrWith');
    near(sl.moicWith, 1.905, MULT, 'moicWith');
    // Closed form equals the bisection IRR of the reference flows.
    near(sl.irrWith, irr([0, -105, 0, 0, 0, 200])!, 1e-12, 'closed form');
    near(sl.irrWithout, irr([-100, 0, 0, 0, 0, 200])!, 1e-12, 'closed form');
  });
});

describe('5 credit, secondaries, evergreen, pacing', () => {
  it.each([
    [0.2, 0.5, 0.0, 0.0],
    [0.5, 1.0, 0.5, 0.0],
    [0.7, 1.0, 1.0, 0.25],
  ])('EV −%s: losses equity %s, mezzanine %s, senior %s', (drop, equity, mezz, senior) => {
    const cs = capitalStackLoss(drop);
    near(cs.Equity, equity, PP, 'Equity');
    near(cs.Mezzanine, mezz, PP, 'Mezzanine');
    near(cs.Senior, senior, PP, 'Senior');
  });

  it('coupon 3.75 % + 5.25 % = 9.00 %; expected loss 2 % × 40 % = 0.80 %', () => {
    near(coupon(), 0.09, PP, 'coupon');
    near(coupon(0.0375, 0.0525), 0.09, PP, 'coupon explicit');
    near(expectedLoss(), 0.008, PP, 'expectedLoss');
    near(expectedLoss(0.02, 0.4), 0.008, PP, 'expectedLoss explicit');
  });

  it('secondary at 85 % of NAV, NAV +8 % p.a., 3 years: MOIC 1.482x, IRR 14.01 %, at par 8.00 %', () => {
    const sd = secondaryDiscount();
    near(sd.moic, 1.482, MULT, 'moic');
    near(sd.irr, 0.1401, PP, 'irr');
    near(sd.irrAtPar, 0.08, PP, 'irrAtPar');
  });

  it('gate 5 %, requests 12 %: paid 5.0 %, fill 41.67 %, queue 7.0 %', () => {
    const g = gate();
    near(g.paid, 0.05, PP, 'paid');
    near(g.fill, 0.4167, PP, 'fill');
    near(g.queued, 0.07, PP, 'queued');
  });

  it('pacing, 6 × USD 400’000, NAV years 1..12', () => {
    const expected = [
      100000, 314190, 653849, 1070988, 1523792, 1966828, 2251796, 2324015, 2155575, 1811608,
      1375718, 932877,
    ];
    const pc = pacing();
    expect(pc).toHaveLength(12);
    expected.forEach((v, i) => near(pc[i], v, USD, `year ${i + 1}`));
  });
});
