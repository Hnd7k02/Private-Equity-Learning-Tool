/**
 * The running example (MASTER_PROMPT §6, single source of truth): «Beispielfonds» and
 * «Beispielfirma». Example values, no market data.
 */
import { rcSchedule, simulateFund, type FundParams, type FundResult } from './fund';
import type { LboParams } from './lbo';

/**
 * Example fund (buyout, fictitious), LP commitment USD 1'000'000: life 10 + 2 years, investment
 * period 5 years, fee 2 % of commitment then 1.5 % of NAV, European waterfall with 8 % hurdle,
 * 100 % catch-up, 20 % carry; calls 25 %, 33.3 % (exactly 1/3), then 50 % of the open
 * commitment; bow 2.5; gross growth 15.5 % p.a.
 */
export const EXAMPLE_FUND: Readonly<FundParams> = Object.freeze({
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

/** Fund size of the example fund in USD (1 billion). */
export const EXAMPLE_FUND_SIZE = 1e9;

/** Vintage year of the example fund. */
export const EXAMPLE_VINTAGE = 2026;

/**
 * Example company (LBO, fictitious, USD millions): EBITDA 20, bought at 10x, leverage 5x,
 * EBITDA growth 8 % p.a., exit after 5 years at 10x, debt paydown 8 % of entry debt per year.
 */
export const EXAMPLE_COMPANY: Readonly<LboParams> = Object.freeze({
  ebitda0: 20,
  mIn: 10,
  lev: 5,
  g: 0.08,
  mOut: 10,
  years: 5,
  paydown: 0.08,
});

/** Yearly return of the example index for the PME (7 % p.a.). */
export const EXAMPLE_INDEX_RATE = 0.07;

let cached: FundResult | undefined;

/** simulateFund(EXAMPLE_FUND), computed once. Treat the result as read-only. */
export function exampleFund(): FundResult {
  cached ??= simulateFund(EXAMPLE_FUND);
  return cached;
}
