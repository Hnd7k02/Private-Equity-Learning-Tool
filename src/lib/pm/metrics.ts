/**
 * Performance metrics: multiples, Kaplan-Schoar PME, Direct Alpha, timing examples and the
 * effect of a subscription line. Port of `ks_pme` and `timing_examples` in
 * docs/reference/pm_reference.py plus UI helpers.
 */
import { annualize, irr } from './irr';
import type { FundRow } from './fund';

/** Distributions to paid-in. Returns 0 if nothing is paid in. */
export function dpi(distributions: number, paidIn: number): number {
  return paidIn > 0 ? distributions / paidIn : 0;
}

/** Residual value (NAV) to paid-in. Returns 0 if nothing is paid in. */
export function rvpi(nav: number, paidIn: number): number {
  return paidIn > 0 ? nav / paidIn : 0;
}

/** Total value to paid-in = DPI + RVPI. Returns 0 if nothing is paid in. */
export function tvpi(distributions: number, nav: number, paidIn: number): number {
  return paidIn > 0 ? (distributions + nav) / paidIn : 0;
}

/** Multiple on invested capital: value / invested. Returns 0 if nothing is invested. */
export function moic(value: number, invested: number): number {
  return invested > 0 ? value / invested : 0;
}

/**
 * Kaplan-Schoar PME: (Σ D_t / I_t + NAV / I_end) / (Σ C_t / I_t), exactly as the Python.
 * @param flowsC contributions (positive), index = year
 * @param flowsD distributions (positive), index = year
 * @param navEnd remaining NAV at the last index date
 * @param index index level at the end of year t; the last entry is the valuation date
 */
export function ksPme(
  flowsC: readonly number[],
  flowsD: readonly number[],
  navEnd: number,
  index: readonly number[],
): number {
  let num = 0;
  for (let t = 0; t < flowsD.length; t++) num += flowsD[t]! / index[t]!;
  num += navEnd / index[index.length - 1]!;
  let den = 0;
  for (let t = 0; t < flowsC.length; t++) den += flowsC[t]! / index[t]!;
  return num / den;
}

/** Index levels (1 + rate)^t for t = 0..years (length years + 1). */
export function indexSeries(rate: number, years: number): number[] {
  const out: number[] = [];
  for (let t = 0; t <= years; t++) out.push((1 + rate) ** t);
  return out;
}

/**
 * Direct Alpha (Gredil, Griffiths and Stucke 2014): compound every net flow (D_t − C_t) to the
 * valuation date with the index (· I_end / I_t), add the NAV at the end, take the IRR a of these
 * flows and return the continuously compounded excess return ln(1 + a).
 * Positive: the fund beat the index. Returns null if the IRR does not exist.
 */
export function directAlpha(
  flowsC: readonly number[],
  flowsD: readonly number[],
  navEnd: number,
  index: readonly number[],
): number | null {
  const n = Math.max(flowsC.length, flowsD.length, index.length);
  const iEnd = index[index.length - 1]!;
  const flows: number[] = [];
  for (let t = 0; t < n; t++) {
    const level = index[t] ?? iEnd;
    flows.push((((flowsD[t] ?? 0) - (flowsC[t] ?? 0)) * iEnd) / level);
  }
  flows[flows.length - 1] = flows[flows.length - 1]! + navEnd;
  const a = irr(flows);
  return a === null ? null : Math.log(1 + a);
}

/** Result of `timingExamples` (camelCase of the Python dict). */
export interface TimingExamples {
  /** 2.0x in 3 years. */
  irr2x3y: number;
  /** 2.0x in 7 years. */
  irr2x7y: number;
  /** 100 paid at t = 0, 200 back at t = 5. */
  irrNoLine: number | null;
  /** Subscription line: 105 paid at t = 1 (one year bridge at 5 %), 200 back at t = 5. */
  irrWithLine: number | null;
  /** 200 / 105. */
  moicWithLine: number;
}

/** Timing examples of the reference (module 06). */
export function timingExamples(): TimingExamples {
  return {
    irr2x3y: 2.0 ** (1 / 3) - 1,
    irr2x7y: 2.0 ** (1 / 7) - 1,
    irrNoLine: irr([-100, 0, 0, 0, 0, 200]),
    irrWithLine: irr([0, -105, 0, 0, 0, 200]),
    moicWithLine: 200 / 105,
  };
}

/** IRR of a multiple earned over `years` (same multiple, different holding period). */
export function timingIrr(multiple: number, years: number): number {
  return annualize(multiple, years);
}

/** IRR curve for holding periods 1..maxYears at a fixed multiple (Timing tab). */
export function timingCurve(multiple: number, maxYears = 10): { years: number; irr: number }[] {
  const out: { years: number; irr: number }[] = [];
  for (let y = 1; y <= maxYears; y++) out.push({ years: y, irr: timingIrr(multiple, y) });
  return out;
}

/** Inputs of `subscriptionLine`. */
export interface SubscriptionLineParams {
  /** Bridge length in years (fractional allowed, e.g. 18 months = 1.5). Must be < years. */
  delayYears: number;
  /** Yearly interest of the line, compounded. */
  cost: number;
  /** Gross multiple of the deal without the line (proceeds / 100). */
  multiple: number;
  /** Years from investment to exit. */
  years: number;
}

/** Result of `subscriptionLine`. */
export interface SubscriptionLineResult {
  irrWithout: number;
  irrWith: number;
  moicWithout: number;
  moicWith: number;
  /** Capital the LP pays at time delayYears per 1 invested: (1 + cost)^delayYears. */
  paidIn: number;
}

/**
 * Effect of a subscription line: the deal is bought at t = 0 with the line; the LP pays
 * 100 · (1 + cost)^d at t = d and receives 100 · multiple at t = years. Closed form:
 * irr = (multiple / paid)^(1 / (years − d)) − 1; for d = 1, cost 5 %, 2.0x, 5 years this equals
 * irr([0, −105, 0, 0, 0, 200]) of the reference.
 * @throws RangeError unless 0 ≤ delayYears < years
 */
export function subscriptionLine(p: SubscriptionLineParams): SubscriptionLineResult {
  const { delayYears: d, cost, multiple, years } = p;
  if (!(d >= 0 && d < years)) {
    throw new RangeError(`subscriptionLine: need 0 ≤ delayYears < years, got ${d} / ${years}`);
  }
  const paidIn = (1 + cost) ** d;
  const moicWith = multiple / paidIn;
  return {
    irrWithout: annualize(multiple, years),
    irrWith: annualize(moicWith, years - d),
    moicWithout: multiple,
    moicWith,
    paidIn,
  };
}

/** DPI, RVPI and TVPI per fund year. */
export interface MultiplesPoint {
  t: number;
  dpi: number;
  rvpi: number;
  tvpi: number;
}

/** DPI · RVPI · TVPI per year from `simulateFund` rows (stacked bars in module 06). */
export function fundMultiplesSeries(rows: readonly FundRow[]): MultiplesPoint[] {
  return rows.map((r) => ({ t: r.t, dpi: r.dpi, rvpi: r.rvpi, tvpi: r.tvpi }));
}

/**
 * KS-PME of a simulated fund against an index growing at `rate` per year, as in the reference:
 * C = calls, D = LP distributions, NAV at the end = net NAV of the last year.
 */
export function fundKsPme(rows: readonly FundRow[], rate: number): number {
  const calls = [0, ...rows.map((r) => r.call)];
  const dists = [0, ...rows.map((r) => r.lpDist)];
  const navEnd = rows.length > 0 ? rows[rows.length - 1]!.netNav : 0;
  return ksPme(calls, dists, navEnd, indexSeries(rate, rows.length));
}
