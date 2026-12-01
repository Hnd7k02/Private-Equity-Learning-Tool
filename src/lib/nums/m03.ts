/**
 * Numbers of module 03 «J-Kurve» for <Num of="m03.…" />. Everything is computed by the
 * calculation core from the example fund (exampleFund()) or from variants of it that match the
 * scenarios of the J-Kurven-Labor (§8.2). Example values, no market data.
 */
import { EXAMPLE_FUND, exampleFund, simulateFund, type FundRow } from '@/lib/pm';
import type { NumDef, NumTable } from './types';

const f = EXAMPLE_FUND;
const { rows, summary } = exampleFund();
const row = (t: number): FundRow => rows[t - 1]!;

/* ---------- Table of selected years (section 2) ---------- */
const TABLE_YEARS = [1, 2, 3, 4, 6, 8, 10, 12] as const;
const yearTable: NumTable = {};
for (const t of TABLE_YEARS) {
  const r = row(t);
  yearTable[`m03.y${t}.call`] = { value: r.call, kind: 'money', note: `call in year ${t}` };
  yearTable[`m03.y${t}.dist`] = { value: r.lpDist, kind: 'money', note: `LP distribution ${t}` };
  yearTable[`m03.y${t}.nav`] = { value: r.netNav, kind: 'money', note: `net NAV end of year ${t}` };
  yearTable[`m03.y${t}.cum`] = { value: r.cumNet, kind: 'money', note: `cum. net cashflow ${t}` };
}

/* ---------- Distributions until the trough, first year with TVPI above 1 ---------- */
const troughYear = summary.trough.year;
const distToTrough = rows.slice(0, troughYear).reduce((a, r) => a + r.lpDist, 0);
const tvpiAboveOne = rows.find((r) => r.tvpi > 1)?.t ?? f.life;

/* ---------- Yale model, worked example of year 2 (section 3) ---------- */
const open2 = f.commitment - row(1).pic;
const grown2 = row(1).nav * (1 + f.growth);
const rd = (t: number, bow = f.bow, life = f.life) => (t / life) ** bow;

/* ---------- Scenarios of the J-Kurven-Labor, from the core (section 3) ---------- */
const LATE_BOW = 4;
const CRISIS_GROWTH = 0.03;
const late = simulateFund({ ...f, bow: LATE_BOW }).summary;
const crisis = simulateFund({ ...f, growth: CRISIS_GROWTH }).summary;
const noFee = simulateFund({ ...f, feeIp: 0, feePost: 0 }).summary;

const year = (t: number | null): NumDef => ({ value: t ?? f.life, kind: 'year' });

export const nums: NumTable = {
  /* section 1: why the curve starts below zero */
  'm03.tvpiYear1': { value: row(1).tvpi, kind: 'multiple', note: 'TVPI after year 1' },
  'm03.feesIp': {
    value: rows.filter((r) => r.t <= f.investPeriod).reduce((a, r) => a + r.fee, 0),
    kind: 'money',
    note: 'fees in the investment period',
  },

  /* section 2: cash flow profile */
  ...yearTable,
  'm03.calledToTrough': {
    value: row(troughYear).pic,
    kind: 'money',
    note: 'paid in until the trough year',
  },
  'm03.distToTrough': { value: distToTrough, kind: 'money', note: 'distributed until trough' },
  'm03.troughAbs': {
    value: -summary.trough.value,
    kind: 'money',
    note: 'trough as a positive amount (capital tied up)',
  },
  'm03.troughShare': {
    value: -summary.trough.value / f.commitment,
    kind: 'pct',
    digits: 0,
    note: 'trough as share of the commitment',
  },
  'm03.tvpiAboveOneYear': { ...year(tvpiAboveOne), note: 'first year with TVPI > 1' },
  'm03.tvpiYear3': { value: row(3).tvpi, kind: 'multiple' },

  /* section 3: Yale model, year 2 step by step */
  'm03.open2': { value: open2, kind: 'money', note: 'open commitment at the start of year 2' },
  'm03.grown2': { value: grown2, kind: 'money', note: 'NAV of year 1 after one year of growth' },
  'm03.rd2': { value: rd(2), kind: 'pct', digits: 2, note: 'distribution rate year 2' },
  'm03.dist2': { value: row(2).distGross, kind: 'money', note: 'gross distribution year 2' },
  'm03.nav2': { value: row(2).nav, kind: 'money', note: 'gross NAV end of year 2' },
  'm03.rd6': { value: rd(6), kind: 'pct', digits: 0, note: 'distribution rate year 6' },
  'm03.rd9': { value: rd(9), kind: 'pct', digits: 0, note: 'distribution rate year 9' },
  'm03.rdLast': { value: rd(f.life), kind: 'pct', digits: 0, note: 'rate in the last year' },
  'm03.rd6Late': {
    value: rd(6, LATE_BOW),
    kind: 'pct',
    digits: 0,
    note: 'distribution rate year 6 at bow 4',
  },
  'm03.rd9Late': {
    value: rd(9, LATE_BOW),
    kind: 'pct',
    digits: 0,
    note: 'distribution rate year 9 at bow 4',
  },

  /* section 3: lab scenarios */
  'm03.lateBow': { value: LATE_BOW, kind: 'num', digits: 0, note: 'bow of «Späte Exits»' },
  'm03.lateTroughYear': year(late.trough.year),
  'm03.lateTrough': { value: late.trough.value, kind: 'money' },
  'm03.lateBreakEven': year(late.breakEvenYear),
  'm03.lateTvpi': { value: late.netTvpi, kind: 'multiple' },
  'm03.crisisGrowth': { value: CRISIS_GROWTH, kind: 'pct', digits: 0, note: 'growth «Krise»' },
  'm03.crisisTrough': { value: crisis.trough.value, kind: 'money' },
  'm03.crisisBreakEven': year(crisis.breakEvenYear),
  'm03.crisisTvpi': { value: crisis.netTvpi, kind: 'multiple' },
  'm03.noFeeTvpi': { value: noFee.netTvpi, kind: 'multiple', note: 'net TVPI without fees' },
  'm03.noFeeIrr': { value: noFee.netIrr ?? 0, kind: 'pct', note: 'net IRR without fees' },

  /* section 4: interim figures of the example fund */
  'm03.dpiYear2': { value: row(2).dpi, kind: 'multiple' },
  'm03.tvpiYear2': { value: row(2).tvpi, kind: 'multiple' },
  'm03.irrYear8': { value: row(8).irr ?? 0, kind: 'pct', note: 'interim IRR year 8' },
  'm03.dpiYear12': { value: row(f.life).dpi, kind: 'multiple', note: 'DPI at the end' },
};
