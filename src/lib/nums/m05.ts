/**
 * Numbers of module 05 (Waterfall) for <Num of="m05.…" />. Example values, no market data.
 * Everything is computed by the calculation core (src/lib/pm/waterfall.ts, fund.ts).
 * The single deal matches the base case of the Waterfall-Rechner: USD 1’000’000 paid in,
 * 2.0× gross after 5 years, terms of the example fund (8 % hurdle, 20 % carry, 100 % catch-up).
 */
import {
  EXAMPLE_FUND,
  TWO_DEAL_DEFAULTS,
  americanVsEuropean,
  annualize,
  exampleFund,
  singleDealWaterfall,
} from '@/lib/pm';
import type { NumTable } from './types';

const f = EXAMPLE_FUND;

/* ---------- One deal through the four tiers ---------- */
const PAID_IN = f.commitment;
const MOIC = 2;
const YEARS = 5;
const deal = (moic: number, years = YEARS, catchUp = f.catchUp) =>
  singleDealWaterfall(PAID_IN, moic, years, f.hurdle, f.carry, catchUp);

const base = deal(MOIC);
/** Lab scenario «Hurdle verfehlt». */
const MISS_MOIC = 1.3;
const miss = deal(MISS_MOIC);
/** Lab scenario «Ohne Catch-up». */
const noCu = deal(MOIC, YEARS, 0);
/** Lab catch-up option 50 %. */
const HALF_CU = 0.5;
const halfCu = deal(MOIC, YEARS, HALF_CU);
/** Same multiple, longer holding period: the hurdle grows, the catch-up is only partly filled. */
const LONG_YEARS = 8;
const long = deal(MOIC, LONG_YEARS);

/** Multiple at which capital plus hurdle are just covered: 1 + prefFull / paid-in. */
const hurdleMultiple = (base.roc + base.prefFull) / PAID_IN;
/** Multiple at which the catch-up is full (GP holds the whole carry share). */
const fullCatchUpMultiple = (base.roc + base.prefFull + base.catchUp) / PAID_IN;

/* ---------- Example fund: where the gross profit goes ---------- */
const { rows, summary: s } = exampleFund();
const grossDist = rows.reduce((a, r) => a + r.distGross, 0);
const invested = rows.reduce((a, r) => a + r.invest, 0);
const grossProfit = grossDist - invested;
const lpNetProfit = s.lpDistributions - s.paidIn;

/* ---------- Two deals: American vs. European ---------- */
const two = TWO_DEAL_DEFAULTS;
const ave = americanVsEuropean();
const euYears = Object.keys(ave.europeanGpByYear).map(Number);

export const nums: NumTable = {
  /* One deal, base case */
  'm05.paidIn': { value: PAID_IN, kind: 'money', note: 'paid in, single deal' },
  'm05.moic': { value: MOIC, kind: 'multiple', note: 'gross multiple, base case' },
  'm05.years': { value: YEARS, kind: 'years', note: 'holding period, base case' },
  'm05.proceeds': { value: PAID_IN * MOIC, kind: 'money', note: 'exit proceeds' },
  'm05.profit': { value: PAID_IN * (MOIC - 1), kind: 'money', note: 'gross profit of the deal' },
  'm05.grossIrr': { value: annualize(MOIC, YEARS), kind: 'pct', note: 'deal IRR before carry' },
  'm05.roc': { value: base.roc, kind: 'money', note: 'tier 1: return of capital' },
  'm05.pref': { value: base.pref, kind: 'money', note: 'tier 2: hurdle amount over 5 years' },
  'm05.catchUp': { value: base.gpCatchUp, kind: 'money', note: 'tier 3: GP catch-up' },
  'm05.lpSplit': { value: base.lpSplit, kind: 'money', note: 'tier 4: LP part of the split' },
  'm05.gpSplit': { value: base.gpSplit, kind: 'money', note: 'tier 4: GP part of the split' },
  'm05.lpTotal': { value: base.lp, kind: 'money' },
  'm05.lpMoic': { value: base.lpMoic, kind: 'multiple' },
  'm05.lpIrr': { value: base.lpIrr, kind: 'pct' },
  'm05.gpTotal': { value: base.gp, kind: 'money', note: 'carry, base case' },
  'm05.gpShare': { value: base.gpShare, kind: 'pct', digits: 0, note: 'GP share of the profit' },
  'm05.cuFactor': {
    value: f.carry / (f.catchUp - f.carry),
    kind: 'num',
    digits: 2,
    note: 'carry / (catch-up − carry) with 100 % catch-up',
  },
  'm05.hurdleMultiple': {
    value: hurdleMultiple,
    kind: 'multiple',
    note: 'gross multiple that just covers capital plus hurdle',
  },
  'm05.fullCatchUpMultiple': {
    value: fullCatchUpMultiple,
    kind: 'multiple',
    note: 'gross multiple from which the GP holds the full carry share',
  },

  /* Lab scenarios */
  'm05.missMoic': { value: MISS_MOIC, kind: 'multiple' },
  'm05.missProfit': { value: PAID_IN * (MISS_MOIC - 1), kind: 'money' },
  'm05.missLpIrr': { value: miss.lpIrr, kind: 'pct' },
  'm05.noCuGp': { value: noCu.gp, kind: 'money', note: 'carry without catch-up' },
  'm05.noCuShare': { value: noCu.gpShare, kind: 'pct' },
  'm05.noCuLpIrr': { value: noCu.lpIrr, kind: 'pct' },
  'm05.noCatchUp': { value: 0, kind: 'pct', digits: 0, note: 'catch-up option 0 %' },
  'm05.halfCu': { value: HALF_CU, kind: 'pct', digits: 0, note: 'catch-up option 50 %' },
  'm05.halfCuTotal': { value: halfCu.gp, kind: 'money', note: 'carry total, catch-up 50 %' },
  'm05.longYears': { value: LONG_YEARS, kind: 'years' },
  'm05.longPref': { value: long.pref, kind: 'money', note: 'hurdle amount over 8 years' },
  'm05.longGp': { value: long.gp, kind: 'money' },
  'm05.longShare': { value: long.gpShare, kind: 'pct' },
  'm05.longLpIrr': { value: long.lpIrr, kind: 'pct' },

  /* Example fund: fees, carry, gross profit */
  'm05.grossProfit': {
    value: grossProfit,
    kind: 'money',
    note: 'gross portfolio profit = LP net profit + fees + carry',
  },
  'm05.lpShareGross': { value: lpNetProfit / grossProfit, kind: 'pct', digits: 0 },
  'm05.feeShareGross': { value: s.fees / grossProfit, kind: 'pct', digits: 0 },
  'm05.carryShareGross': { value: s.carry / grossProfit, kind: 'pct', digits: 0 },
  'm05.gpShareGross': {
    value: (s.fees + s.carry) / grossProfit,
    kind: 'pct',
    digits: 0,
    note: 'fees plus carry as a share of the gross profit',
  },
  'm05.year6': { value: rows[5]!.t, kind: 'year' },
  'm05.feeYear6': { value: rows[5]!.fee, kind: 'money' },
  'm05.year10': { value: rows[9]!.t, kind: 'year' },
  'm05.feeYear10': { value: rows[9]!.fee, kind: 'money' },
  'm05.moicGap': {
    value: s.grossMoic - s.netTvpi,
    kind: 'multiple',
    note: 'gross MOIC minus net TVPI',
  },
  'm05.irrGapPp': {
    value: ((s.grossIrr ?? 0) - (s.netIrr ?? 0)) * 100,
    kind: 'num',
    digits: 1,
    note: 'gross IRR minus net IRR in percentage points',
  },

  /* Two deals: American vs. European */
  'm05.dealIn': { value: two.aIn, kind: 'money', note: 'invested per deal' },
  'm05.aOut': { value: two.aOut, kind: 'money' },
  'm05.aMoic': { value: two.aOut / two.aIn, kind: 'multiple' },
  'm05.aYear': { value: two.aYear, kind: 'year' },
  'm05.bOut': { value: two.bOut, kind: 'money' },
  'm05.bMoic': { value: two.bOut / two.bIn, kind: 'multiple' },
  'm05.bLoss': { value: two.bIn - two.bOut, kind: 'money', note: 'loss of deal B (positive)' },
  'm05.bYear': { value: two.bYear, kind: 'year' },
  'm05.amCarry': { value: ave.americanGpYear2, kind: 'money', note: 'American carry after deal A' },
  'm05.fundProfit': { value: ave.fundProfit, kind: 'money' },
  'm05.allowed': { value: ave.allowed, kind: 'money', note: 'carry allowed over the whole fund' },
  'm05.clawback': { value: ave.clawback, kind: 'money' },
  'm05.euCarry': { value: ave.europeanGp, kind: 'money' },
  'm05.euCarryYear': {
    value: euYears.length ? Math.max(...euYears) : two.bYear,
    kind: 'year',
    note: 'year in which the European carry is paid',
  },
};
