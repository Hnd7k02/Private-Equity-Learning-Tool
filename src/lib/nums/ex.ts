/**
 * Numbers of the running example (§6) for <Num of="ex.…" />, shared by all modules.
 * Example values, no market data. Everything is computed by the calculation core.
 */
import {
  EXAMPLE_COMPANY,
  EXAMPLE_FUND,
  EXAMPLE_FUND_SIZE,
  EXAMPLE_INDEX_RATE,
  EXAMPLE_VINTAGE,
  exampleFund,
  fundKsPme,
  lbo,
} from '@/lib/pm';
import type { NumTable } from './types';

const f = EXAMPLE_FUND;
const { rows, summary: s } = exampleFund();
const c = EXAMPLE_COMPANY;
const deal = lbo(c);
const paidIn = rows[rows.length - 1]!.pic;

export const nums: NumTable = {
  /* ---------- Beispielfonds: terms ---------- */
  'ex.fundSize': { value: EXAMPLE_FUND_SIZE, kind: 'mrd', note: 'fund size' },
  'ex.vintage': { value: EXAMPLE_VINTAGE, kind: 'num', digits: 0, group: false },
  'ex.commitment': { value: f.commitment, kind: 'money', note: 'LP commitment' },
  'ex.life': { value: f.life, kind: 'years', note: 'fund life incl. extensions' },
  'ex.lifeBase': {
    value: f.life - 2,
    kind: 'years',
    note: '10 years before the 2 extension years',
  },
  'ex.extension': { value: 2, kind: 'years', note: 'extension years' },
  'ex.investPeriod': { value: f.investPeriod, kind: 'years' },
  'ex.feeIp': { value: f.feeIp, kind: 'pct', digits: 0, note: 'fee on commitment, years 1–5' },
  'ex.feePost': { value: f.feePost, kind: 'pct', digits: 1, note: 'fee on NAV afterwards' },
  'ex.feeIpAmount': { value: f.feeIp * f.commitment, kind: 'money', note: 'yearly fee in IP' },
  'ex.hurdle': { value: f.hurdle, kind: 'pct', digits: 0 },
  'ex.carry': { value: f.carry, kind: 'pct', digits: 0 },
  'ex.lpShare': { value: 1 - f.carry, kind: 'pct', digits: 0, note: 'LP share in the split' },
  'ex.catchUp': { value: f.catchUp, kind: 'pct', digits: 0 },
  'ex.rc1': { value: f.rc[0]!, kind: 'pct', digits: 0, note: 'call rate year 1' },
  'ex.rc2': { value: f.rc[1]!, kind: 'pct', digits: 1, note: 'call rate year 2' },
  'ex.rc3': { value: f.rc[2]!, kind: 'pct', digits: 0, note: 'call rate from year 3' },
  'ex.bow': { value: f.bow, kind: 'num', digits: 1 },
  'ex.growth': { value: f.growth, kind: 'pct', digits: 1, note: 'gross NAV growth p.a.' },
  'ex.indexRate': { value: EXAMPLE_INDEX_RATE, kind: 'pct', digits: 0 },

  /* ---------- Beispielfonds: results ---------- */
  'ex.call1': { value: rows[0]!.call, kind: 'money' },
  'ex.call2': { value: rows[1]!.call, kind: 'money' },
  'ex.call3': { value: rows[2]!.call, kind: 'money' },
  'ex.call4': { value: rows[3]!.call, kind: 'money' },
  'ex.calledBy3': { value: rows[2]!.pic, kind: 'money', note: 'paid in after year 3' },
  'ex.uncalledAfter3': {
    value: f.commitment - rows[2]!.pic,
    kind: 'money',
    note: 'dry powder after year 3',
  },
  'ex.calledBy5': { value: rows[4]!.pic, kind: 'money' },
  'ex.paidIn': { value: paidIn, kind: 'money', note: 'paid in after 12 years' },
  'ex.invested1': { value: rows[0]!.invest, kind: 'money', note: 'invested in year 1 after fee' },
  'ex.troughYear': { value: s.trough.year, kind: 'year' },
  'ex.trough': { value: s.trough.value, kind: 'money', note: 'lowest cumulative net cashflow' },
  'ex.breakEvenYear': { value: s.breakEvenYear ?? f.life, kind: 'year' },
  'ex.grossMoic': { value: s.grossMoic, kind: 'multiple' },
  'ex.grossIrr': { value: s.grossIrr ?? 0, kind: 'pct' },
  'ex.netTvpi': { value: s.netTvpi, kind: 'multiple' },
  'ex.netIrr': { value: s.netIrr ?? 0, kind: 'pct' },
  'ex.fees': { value: s.fees, kind: 'money', note: 'total management fees' },
  'ex.carryTotal': { value: s.carry, kind: 'money', note: 'total carry to the GP' },
  'ex.lpDistributions': { value: rows.reduce((a, r) => a + r.lpDist, 0), kind: 'money' },
  'ex.netProfit': {
    value: rows.reduce((a, r) => a + r.lpDist, 0) - paidIn,
    kind: 'money',
    note: 'LP net profit',
  },
  'ex.irrYear2': { value: rows[1]!.irr ?? 0, kind: 'pct', digits: 1, note: 'interim IRR year 2' },
  'ex.irrYear4': { value: rows[3]!.irr ?? 0, kind: 'pct', digits: 1 },
  'ex.tvpiYear4': { value: rows[3]!.tvpi, kind: 'multiple' },
  'ex.dpiYear4': { value: rows[3]!.dpi, kind: 'multiple' },
  'ex.dpiYear8': { value: rows[7]!.dpi, kind: 'multiple' },
  'ex.tvpiYear8': { value: rows[7]!.tvpi, kind: 'multiple' },
  'ex.navPeak': {
    value: Math.max(...rows.map((r) => r.nav)),
    kind: 'money',
    note: 'peak gross NAV',
  },
  'ex.navPeakYear': {
    value: rows.reduce((best, r) => (r.nav > best.nav ? r : best), rows[0]!).t,
    kind: 'year',
  },
  'ex.ksPme': { value: fundKsPme(rows, EXAMPLE_INDEX_RATE), kind: 'num', digits: 2 },

  /* ---------- Beispielfirma (LBO, USD) ---------- */
  'ex.ebitda': { value: c.ebitda0 * 1e6, kind: 'mio', digits: 0 },
  'ex.entryMultiple': { value: c.mIn, kind: 'multiple', digits: 0 },
  'ex.leverage': { value: c.lev, kind: 'multiple', digits: 0 },
  'ex.ebitdaGrowth': { value: c.g, kind: 'pct', digits: 0 },
  'ex.exitMultiple': { value: c.mOut, kind: 'multiple', digits: 0 },
  'ex.holding': { value: c.years, kind: 'years' },
  'ex.paydown': { value: c.paydown, kind: 'pct', digits: 0, note: 'of entry debt per year' },
  'ex.ev0': { value: deal.ev0 * 1e6, kind: 'mio', digits: 0 },
  'ex.debt0': { value: deal.debt0 * 1e6, kind: 'mio', digits: 0 },
  'ex.eq0': { value: deal.eq0 * 1e6, kind: 'mio', digits: 0 },
  'ex.ebitdaT': { value: deal.ebitdaT * 1e6, kind: 'mio', digits: 1 },
  'ex.evT': { value: deal.evT * 1e6, kind: 'mio', digits: 1 },
  'ex.debtT': { value: deal.debtT * 1e6, kind: 'mio', digits: 0 },
  'ex.eqT': { value: deal.eqT * 1e6, kind: 'mio', digits: 1 },
  'ex.bridgeGrowth': { value: deal.growth * 1e6, kind: 'mio', digits: 1 },
  'ex.bridgeMultiple': { value: deal.multiple * 1e6, kind: 'mio', digits: 1 },
  'ex.bridgeDelever': { value: deal.delever * 1e6, kind: 'mio', digits: 1 },
  'ex.lboMoic': { value: deal.moic, kind: 'multiple' },
  'ex.lboIrr': { value: deal.irr, kind: 'pct' },
  'ex.equityShare': {
    value: deal.eq0 / deal.ev0,
    kind: 'pct',
    digits: 0,
    note: 'equity share of EV',
  },
};
