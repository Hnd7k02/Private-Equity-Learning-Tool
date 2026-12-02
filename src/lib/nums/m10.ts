/**
 * Numbers of module 10 (Portfolio) for <Num of="m10.…" />. Example values, no market data.
 * Everything is computed by the calculation core (src/lib/pm/pacing.ts):
 * - the reference pacing programme of the Python reference: six yearly commitments of
 *   USD 400’000 to funds like the Beispielfonds (without fees), NAV in years 1..12;
 * - the Pacing-Planer default plan (USD 100 Mio., 5 % growth of the rest, commitments every year)
 *   and the commitment that hits a target share of 15 %;
 * - the denominator effect of a market correction of −20 %.
 */
import {
  DEFAULT_PACING_PLAN,
  denominatorEffect,
  pacing,
  pacingPlan,
  peakShare,
  solveCommitment,
  unfundedSeries,
} from '@/lib/pm';
import type { NumTable } from './types';

/* ---------- Reference programme: 6 × USD 400’000 ---------- */
const COMMIT = 400_000;
const VINTAGES = 6;
const HORIZON = 12;
const navs = pacing(COMMIT, VINTAGES, HORIZON);
const unfunded = unfundedSeries(COMMIT, VINTAGES, HORIZON);
const navPeak = Math.max(...navs);
const navPeakYear = navs.indexOf(navPeak) + 1;
const unfPeak = Math.max(...unfunded);
const unfPeakYear = unfunded.indexOf(unfPeak) + 1;

const paceNums: NumTable = {};
navs.forEach((v, i) => {
  paceNums[`m10.pace${i + 1}`] = { value: v, kind: 'money', note: `programme NAV, year ${i + 1}` };
});
unfunded.forEach((v, i) => {
  paceNums[`m10.unf${i + 1}`] = {
    value: v,
    kind: 'money',
    note: `open commitments, year ${i + 1}`,
  };
});

/* ---------- Pacing-Planer: default plan and solved plan ---------- */
const P = DEFAULT_PACING_PLAN;
const TARGET = 0.15;
const base = pacingPlan();
const basePeak = peakShare(base);
const basePeakYear = base.find((y) => y.share === basePeak)!.year;
const solved =
  solveCommitment(TARGET, P.portfolio, P.growthOther, {
    yearsCommitting: P.yearsCommitting,
    horizon: P.horizon,
  }) ?? 0;
const plan = pacingPlan({ commitPerYear: solved });
const planPeak = peakShare(plan);
const peakRow = plan.find((y) => y.share === planPeak)!;
const planNavMax = Math.max(...plan.map((y) => y.nav));
/** Exposure in the peak year: NAV plus open commitments, as a share of the whole portfolio. */
const exposure = (peakRow.nav + peakRow.unfunded) / peakRow.total;
/** Overcommitment: NAV plus open commitments over the target amount (target share · total). */
const overRatio = (peakRow.nav + peakRow.unfunded) / (TARGET * peakRow.total);

/* ---------- Denominator effect ---------- */
const SHARE_BEFORE = TARGET;
const DROP = P.shockDrop;
const shareAfter = denominatorEffect(SHARE_BEFORE, DROP);

export const nums: NumTable = {
  /* Reference programme */
  'm10.paceCommit': { value: COMMIT, kind: 'money', note: 'commitment per year' },
  'm10.paceVintages': { value: VINTAGES, kind: 'num', digits: 0, note: 'number of commitments' },
  'm10.paceTotal': { value: COMMIT * VINTAGES, kind: 'money', note: 'total commitments' },
  ...paceNums,
  'm10.paceNavPeak': { value: navPeak, kind: 'money' },
  'm10.paceNavPeakYear': { value: navPeakYear, kind: 'year' },
  'm10.paceNavPeakShare': {
    value: navPeak / (COMMIT * VINTAGES),
    kind: 'pct',
    digits: 0,
    note: 'peak NAV / total commitments',
  },
  'm10.paceUnfPeak': { value: unfPeak, kind: 'money', note: 'peak open commitments' },
  'm10.paceUnfPeakYear': { value: unfPeakYear, kind: 'year' },

  /* Pacing-Planer default plan */
  'm10.planPortfolio': { value: P.portfolio, kind: 'mio', digits: 0 },
  'm10.planGrowth': { value: P.growthOther, kind: 'pct', digits: 0 },
  'm10.planCommit': { value: P.commitPerYear, kind: 'mio', digits: 1, note: 'Basis scenario' },
  'm10.planYears': { value: P.yearsCommitting, kind: 'years', note: 'years with a commitment' },
  'm10.planCommitOver': {
    value: P.commitPerYear * 2,
    kind: 'mio',
    digits: 1,
    note: 'scenario Overcommitment',
  },
  'm10.planCommitHalf': {
    value: P.commitPerYear / 2,
    kind: 'mio',
    digits: 1,
    note: 'scenario Zu vorsichtig',
  },
  'm10.planPeak': { value: basePeak, kind: 'pct', digits: 1, note: 'peak share, Basis' },
  'm10.planPeakYear': { value: basePeakYear, kind: 'year' },
  'm10.target': { value: TARGET, kind: 'pct', digits: 0, note: 'target share' },

  /* Solved plan: peak share = target */
  'm10.solveCommit': { value: solved, kind: 'mio', digits: 1, note: 'commitment per year' },
  'm10.solveRate': {
    value: solved / P.portfolio,
    kind: 'pct',
    digits: 1,
    note: 'commitment as a share of the start portfolio',
  },
  'm10.solveTotal': {
    value: solved * P.yearsCommitting,
    kind: 'mio',
    digits: 1,
    note: 'commitments over 12 years',
  },
  'm10.solveNavMax': { value: planNavMax, kind: 'mio', digits: 1, note: 'highest NAV' },
  'm10.solvePeakYear': { value: peakRow.year, kind: 'year' },
  'm10.solveTotalPeak': {
    value: peakRow.total,
    kind: 'mio',
    digits: 1,
    note: 'whole portfolio in the peak year',
  },
  'm10.solveNav': { value: peakRow.nav, kind: 'mio', digits: 1, note: 'NAV in the peak year' },
  'm10.solveUnfunded': {
    value: peakRow.unfunded,
    kind: 'mio',
    digits: 1,
    note: 'open commitments in the peak year',
  },
  'm10.solveExposure': {
    value: exposure,
    kind: 'pct',
    digits: 1,
    note: '(NAV + open commitments) / total portfolio in the peak year',
  },
  'm10.overRatio': {
    value: overRatio,
    kind: 'pct',
    digits: 0,
    note: '(NAV + open commitments) / target amount',
  },

  /* Denominator effect */
  'm10.denomBefore': { value: SHARE_BEFORE, kind: 'pct', digits: 0 },
  'm10.denomDrop': { value: DROP, kind: 'pct', digits: 0, note: 'size of the market correction' },
  'm10.denomAfter': { value: shareAfter, kind: 'pct', digits: 1 },
  /* … the same per 100 of portfolio */
  'm10.denomPm': { value: 100 * SHARE_BEFORE, kind: 'num', digits: 0, note: 'private, per 100' },
  'm10.denomRestBefore': {
    value: 100 * (1 - SHARE_BEFORE),
    kind: 'num',
    digits: 0,
    note: 'rest before the drop, per 100',
  },
  'm10.denomRestAfter': {
    value: 100 * (1 - SHARE_BEFORE) * (1 - DROP),
    kind: 'num',
    digits: 0,
    note: 'rest after the drop, per 100',
  },
  'm10.denomTotalAfter': {
    value: 100 * (SHARE_BEFORE + (1 - SHARE_BEFORE) * (1 - DROP)),
    kind: 'num',
    digits: 0,
    note: 'portfolio after the drop, per 100',
  },
};
