/**
 * Fund model: Takahashi-Alexander (Yale) in yearly steps with management fees, a time-based
 * European waterfall and the net NAV as the LP share of a hypothetical liquidation at NAV.
 * Port of `FundParams` and `simulate_fund` in docs/reference/pm_reference.py.
 * Conventions: all cash flows at the end of year t = 1..life, t = 0 is the commitment.
 */
import { irr } from './irr';
import { copyState, createState, distribute } from './waterfall';

/** Fund parameters. Field names are the camelCase of the Python `FundParams`. */
export interface FundParams {
  /** LP commitment in USD. */
  commitment: number;
  /** Fund life L in years (10 + 2). */
  life: number;
  /** Bow B: shape of the distribution profile. */
  bow: number;
  /** Gross NAV growth G per year. */
  growth: number;
  /** Rate of contribution per year (share of the open commitment called), length ≥ life. */
  rc: readonly number[];
  /** Management fee in the investment period, on commitment. */
  feeIp: number;
  /** Management fee after the investment period, on NAV at the start of the year. */
  feePost: number;
  /** Investment period in years. */
  investPeriod: number;
  /** Hurdle rate of the European waterfall, compounded yearly. */
  hurdle: number;
  /** Carried interest. */
  carry: number;
  /** GP share in the catch-up tier (1 = full catch-up). */
  catchUp: number;
}

/**
 * Builds a rate-of-contribution schedule [first, second, rest, rest, …] of length `life`
 * (for life < 2 the schedule is cut accordingly).
 */
export function rcSchedule(first: number, second: number, rest: number, life: number): number[] {
  const out = [first, second];
  for (let t = 2; t < life; t++) out.push(rest);
  return out.slice(0, Math.max(life, 0));
}

/** Python defaults (identical to the example fund of MASTER_PROMPT §6). */
export const DEFAULT_FUND_PARAMS: Readonly<FundParams> = Object.freeze({
  commitment: 1_000_000,
  life: 12,
  bow: 2.5,
  growth: 0.155,
  rc: Object.freeze(rcSchedule(0.25, 1 / 3, 0.5, 12)),
  feeIp: 0.02,
  feePost: 0.015,
  investPeriod: 5,
  hurdle: 0.08,
  carry: 0.2,
  catchUp: 1,
});

/** One fund year. Fields up to `irr` mirror the Python row dict; the rest are UI helpers. */
export interface FundRow {
  /** Fund year 1..life. */
  t: number;
  /** Capital called from the LP. */
  call: number;
  /** Management fee due this year. */
  fee: number;
  /** Capital invested (call minus the part of the fee paid from it). */
  invest: number;
  /** Gross distribution from the portfolio. */
  distGross: number;
  /** Distribution to the LP. */
  lpDist: number;
  /** Carry paid to the GP. */
  gpCarry: number;
  /** Gross NAV at year end. */
  nav: number;
  /** Net NAV: LP share of a hypothetical liquidation at NAV. */
  netNav: number;
  /** Paid-in capital, cumulative. */
  pic: number;
  /** Cumulative net cash flow of the LP (distributions − paid-in): the J-curve. */
  cumNet: number;
  dpi: number;
  rvpi: number;
  tvpi: number;
  /** Interim net IRR including net NAV; null in year 1 or without sign change. */
  irr: number | null;
  /** Cumulative gross portfolio flows (distGross − invest): the gross J-curve. */
  grossCum: number;
  /** Cumulative management fees. */
  feesCum: number;
  /** Cumulative carry. */
  carryCum: number;
}

/** Fund summary. Fields up to `grossFlows` mirror the Python summary dict. */
export interface FundSummary {
  /** Gross MOIC: total gross distributions / total invested. */
  grossMoic: number;
  /** Gross IRR of the portfolio flows. */
  grossIrr: number | null;
  /** Net TVPI at the end of the fund life. */
  netTvpi: number;
  /** Net IRR of the LP flows. */
  netIrr: number | null;
  /** Total management fees. */
  fees: number;
  /** Total carry. */
  carry: number;
  /** Net LP cash flows, index = year (t = 0 is 0). */
  lpFlows: number[];
  /** Gross portfolio flows (−invest + distGross), index = year. */
  grossFlows: number[];
  /** Low point of the J-curve (first minimum of cumNet). */
  trough: { year: number; value: number };
  /** First year with cumNet > 0, null if never. */
  breakEvenYear: number | null;
  /** Total paid-in capital. */
  paidIn: number;
  /** Total distributions to the LP. */
  lpDistributions: number;
}

/** Result of `simulateFund`. */
export interface FundResult {
  rows: FundRow[];
  summary: FundSummary;
}

/**
 * Simulates the fund year by year. Exact port of `simulate_fund`.
 * Fees are paid first from the call, the rest from distributions; a fee that cannot be paid from
 * distributions reduces the NAV. The hurdle accrues on unreturned capital plus unpaid hurdle.
 * @throws RangeError if `rc` is shorter than `life`
 */
export function simulateFund(p: FundParams): FundResult {
  if (p.rc.length < p.life) {
    throw new RangeError(`simulateFund: rc has ${p.rc.length} entries, life is ${p.life}`);
  }
  let nav = 0;
  let pic = 0;
  const state = createState();
  const rows: FundRow[] = [];
  const lpFlows = [0];
  const grossFlows = [0];
  let distCum = 0;
  let grossCum = 0;
  let feesCum = 0;
  let carryCum = 0;
  for (let t = 1; t <= p.life; t++) {
    const call = p.rc[t - 1]! * (p.commitment - pic);
    pic += call;
    const feeDue = t <= p.investPeriod ? p.feeIp * p.commitment : p.feePost * nav;
    const feeFromCall = Math.min(call, feeDue);
    const invest = call - feeFromCall;
    const feeRest = feeDue - feeFromCall;
    const grown = nav * (1 + p.growth);
    const distGross = (t / p.life) ** p.bow * grown;
    nav = grown + invest - distGross;
    let cash = distGross - feeRest;
    if (cash < 0) {
      // A fee that cannot be paid from distributions reduces the NAV.
      nav += cash;
      cash = 0;
    }
    state.pref += (state.unreturned + state.pref) * p.hurdle;
    state.unreturned += call;
    const { lp: lpD, gp: gpD } = distribute(state, cash, p);
    const hypo = copyState(state);
    const { lp: lpNav } = distribute(hypo, nav, p);
    lpFlows.push(lpD - call);
    grossFlows.push(distGross - invest);
    distCum += lpD;
    grossCum += distGross - invest;
    feesCum += feeDue;
    carryCum += gpD;
    let rowIrr: number | null = null;
    if (t >= 2) {
      const interim = lpFlows.slice();
      interim[interim.length - 1] = lpFlows[lpFlows.length - 1]! + lpNav;
      rowIrr = irr(interim);
    }
    rows.push({
      t,
      call,
      fee: feeDue,
      invest,
      distGross,
      lpDist: lpD,
      gpCarry: gpD,
      nav,
      netNav: lpNav,
      pic,
      cumNet: distCum - pic,
      dpi: pic > 0 ? distCum / pic : 0,
      rvpi: pic > 0 ? lpNav / pic : 0,
      tvpi: pic > 0 ? (distCum + lpNav) / pic : 0,
      irr: rowIrr,
      grossCum,
      feesCum,
      carryCum,
    });
  }
  let totalInvest = 0;
  let totalGross = 0;
  let fees = 0;
  let carry = 0;
  for (const r of rows) {
    totalInvest += r.invest;
    totalGross += r.distGross;
    fees += r.fee;
    carry += r.gpCarry;
  }
  let trough = { year: 0, value: 0 };
  let breakEvenYear: number | null = null;
  for (const r of rows) {
    if (trough.year === 0 || r.cumNet < trough.value) trough = { year: r.t, value: r.cumNet };
    if (breakEvenYear === null && r.cumNet > 0) breakEvenYear = r.t;
  }
  const last = rows[rows.length - 1];
  return {
    rows,
    summary: {
      grossMoic: totalInvest > 0 ? totalGross / totalInvest : 0,
      grossIrr: irr(grossFlows),
      netTvpi: last ? last.tvpi : 0,
      netIrr: irr(lpFlows),
      fees,
      carry,
      lpFlows,
      grossFlows,
      trough,
      breakEvenYear,
      paidIn: pic,
      lpDistributions: distCum,
    },
  };
}
