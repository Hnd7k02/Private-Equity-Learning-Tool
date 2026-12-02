/**
 * Numbers of module 06 (Kennzahlen) for <Num of="m06.…" />. Example values, no market data.
 * Everything is computed by the calculation core (src/lib/pm/metrics.ts, fund.ts): the timing
 * and subscription-line examples of the reference and the multiples and PME of the example fund.
 */
import {
  EXAMPLE_INDEX_RATE,
  directAlpha,
  exampleFund,
  fundKsPme,
  indexSeries,
  subscriptionLine,
  timingExamples,
  timingIrr,
} from '@/lib/pm';
import type { NumTable } from './types';

/* ---------- Timing: the same multiple over different holding periods ---------- */
const TIMING_MULTIPLE = 2;
const SHORT = 3;
const LONG = 7;
/** Cash flow base of the timing examples (USD 100 in, multiple × 100 back). */
const BASE = 100;
const tx = timingExamples();
/** Misconception «higher IRR = better fund»: 1.3× in 1 year vs. 3.0× in 7 years. */
const FLIP = { multiple: 1.3, years: 1 };
const BIG = { multiple: 3, years: LONG };

/* ---------- Example fund: multiples over time ---------- */
const { rows, summary: s } = exampleFund();
const row = (t: number) => rows[t - 1]!;
/** Fund years shown in the table of section 2. */
const Y4 = 4;
const Y8 = 8;
const last = rows[rows.length - 1]!;

/* ---------- PME against the example index ---------- */
const calls = [0, ...rows.map((r) => r.call)];
const dists = [0, ...rows.map((r) => r.lpDist)];
const navEnd = last.netNav;
const index = indexSeries(EXAMPLE_INDEX_RATE, rows.length);
const iEnd = index[index.length - 1]!;
/** Both sides valued at the end of the fund life (the KS-PME is their ratio). */
let fundValue = navEnd;
let indexValue = 0;
for (let t = 0; t < calls.length; t++) {
  fundValue += (dists[t]! * iEnd) / index[t]!;
  indexValue += (calls[t]! * iEnd) / index[t]!;
}
const ksPme = fundKsPme(rows, EXAMPLE_INDEX_RATE);
const da = directAlpha(calls, dists, navEnd, index) ?? 0;
/** Index return at which the KS-PME is exactly 1 (bisection; the KS-PME falls as the index rises). */
function pmeBreakEven(): number {
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (fundKsPme(rows, mid) > 1) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
/** Lab presets «Flacher Index» and «Starker Index». */
const FLAT_RATE = 0;
const STRONG_RATE = 0.12;

/* ---------- Subscription line: reference example ---------- */
const SL = { delayYears: 1, cost: 0.05, multiple: 2, years: 5 };
const sl = subscriptionLine(SL);

export const nums: NumTable = {
  /* Timing */
  'm06.multiple': { value: TIMING_MULTIPLE, kind: 'multiple', digits: 1 },
  'm06.short': { value: SHORT, kind: 'years' },
  'm06.long': { value: LONG, kind: 'years' },
  'm06.base': { value: BASE, kind: 'money', note: 'paid in, timing example' },
  'm06.back': { value: BASE * TIMING_MULTIPLE, kind: 'money', note: 'paid back, timing example' },
  'm06.irrShort': { value: tx.irr2x3y, kind: 'pct', digits: 2, note: '2.0× in 3 years' },
  'm06.irrLong': { value: tx.irr2x7y, kind: 'pct', digits: 2, note: '2.0× in 7 years' },
  'm06.oneYear': { value: 1, kind: 'years' },
  'm06.irrOneYear': {
    value: timingIrr(TIMING_MULTIPLE, 1),
    kind: 'pct',
    digits: 0,
    note: '2.0× in 1 year',
  },
  /* Higher IRR, less money: a quick flip vs. a long hold */
  'm06.flipMultiple': { value: FLIP.multiple, kind: 'multiple', digits: 1 },
  'm06.flipIrr': { value: timingIrr(FLIP.multiple, FLIP.years), kind: 'pct', digits: 0 },
  'm06.flipProfit': { value: BASE * (FLIP.multiple - 1), kind: 'money' },
  'm06.bigMultiple': { value: BIG.multiple, kind: 'multiple', digits: 1 },
  'm06.bigIrr': { value: timingIrr(BIG.multiple, BIG.years), kind: 'pct' },
  'm06.bigProfit': { value: BASE * (BIG.multiple - 1), kind: 'money' },

  /* DPI · RVPI · TVPI of the example fund */
  'm06.y4': { value: Y4, kind: 'year' },
  'm06.y8': { value: Y8, kind: 'year' },
  'm06.rvpiYear4': { value: row(Y4).rvpi, kind: 'multiple' },
  'm06.rvpiYear8': { value: row(Y8).rvpi, kind: 'multiple' },
  'm06.irrYear8': { value: row(Y8).irr ?? 0, kind: 'pct' },
  'm06.dpiEnd': { value: last.dpi, kind: 'multiple' },
  'm06.rvpiEnd': { value: last.rvpi, kind: 'multiple' },
  'm06.endYear': { value: last.t, kind: 'year' },

  /* PME */
  'm06.pmeExcess': {
    value: ksPme - 1,
    kind: 'pct',
    digits: 0,
    note: 'KS-PME − 1: extra value over the whole life',
  },
  'm06.pmeFundValue': {
    value: fundValue,
    kind: 'money',
    note: 'distributions reinvested in the index + NAV, at the end',
  },
  'm06.pmeIndexValue': {
    value: indexValue,
    kind: 'money',
    note: 'the same capital calls invested in the index, at the end',
  },
  'm06.pmeBreakEven': {
    value: pmeBreakEven(),
    kind: 'pct',
    note: 'index return with KS-PME = 1 (equals the net IRR)',
  },
  'm06.flatRate': { value: FLAT_RATE, kind: 'pct', digits: 0 },
  'm06.pmeFlat': {
    value: fundKsPme(rows, FLAT_RATE),
    kind: 'num',
    digits: 2,
    note: 'KS-PME against an index without return = TVPI',
  },
  'm06.strongRate': { value: STRONG_RATE, kind: 'pct', digits: 0 },
  'm06.pmeStrong': { value: fundKsPme(rows, STRONG_RATE), kind: 'num', digits: 2 },
  'm06.directAlpha': {
    value: da,
    kind: 'pct',
    digits: 2,
    note: 'Direct Alpha, continuously compounded',
  },
  'm06.excessSimple': {
    value: (1 + (s.netIrr ?? 0)) / (1 + EXAMPLE_INDEX_RATE) - 1,
    kind: 'pct',
    digits: 2,
    note: '(1 + net IRR) / (1 + index) − 1',
  },

  /* Subscription line */
  'm06.slDelay': { value: SL.delayYears, kind: 'years' },
  'm06.slCost': { value: SL.cost, kind: 'pct', digits: 0 },
  'm06.slYears': { value: SL.years, kind: 'years' },
  'm06.slPaidIn': { value: BASE * sl.paidIn, kind: 'money', note: 'paid in after the bridge' },
  'm06.slIrrWithout': { value: sl.irrWithout, kind: 'pct', digits: 2 },
  'm06.slIrrWith': { value: sl.irrWith, kind: 'pct', digits: 2 },
  'm06.slMoicWithout': { value: sl.moicWithout, kind: 'multiple', digits: 3 },
  'm06.slMoicWith': { value: sl.moicWith, kind: 'multiple', digits: 3 },
  'm06.slIrrGainPp': {
    value: (sl.irrWith - sl.irrWithout) * 100,
    kind: 'num',
    digits: 1,
    note: 'IRR gain in percentage points',
  },
};
