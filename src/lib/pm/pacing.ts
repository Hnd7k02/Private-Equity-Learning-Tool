/**
 * Commitment pacing: NAV build-up from equal yearly commitments (superposition of vintages, no
 * fees), open commitments, a planner with the rest of the portfolio, a solver for the commitment
 * that reaches a target share and the denominator effect.
 * `pacing` is an exact port of `pacing` in docs/reference/pm_reference.py.
 */
import { DEFAULT_FUND_PARAMS, type FundParams } from './fund';

/** The fund parameters the pacing model uses (fees are ignored). */
export type PacingFundParams = Pick<FundParams, 'life' | 'bow' | 'growth' | 'rc'>;

/** Python default for pacing: the example fund without fees. */
export const PACING_FUND_PARAMS: Readonly<FundParams> = Object.freeze({
  ...DEFAULT_FUND_PARAMS,
  feeIp: 0,
  feePost: 0,
});

/** Cash flows of a commitment of 1, by age 1..life (index = age − 1). */
export interface UnitVintage {
  /** NAV at the end of each age. */
  nav: number[];
  /** Capital called in each age. */
  calls: number[];
  /** Distributions in each age. */
  dists: number[];
  /** Open (uncalled) commitment at the end of each age. */
  unfunded: number[];
}

/**
 * One vintage with commitment 1 (Takahashi-Alexander without fees; calls are fully invested).
 * @throws RangeError if `rc` is shorter than `life`
 */
export function unitVintage(p: PacingFundParams = PACING_FUND_PARAMS): UnitVintage {
  if (p.rc.length < p.life) {
    throw new RangeError(`unitVintage: rc has ${p.rc.length} entries, life is ${p.life}`);
  }
  const out: UnitVintage = { nav: [], calls: [], dists: [], unfunded: [] };
  let nav = 0;
  let pic = 0;
  for (let t = 1; t <= p.life; t++) {
    const call = p.rc[t - 1]! * (1.0 - pic);
    pic += call;
    const grown = nav * (1 + p.growth);
    const d = (t / p.life) ** p.bow * grown;
    nav = grown + call - d;
    out.nav.push(nav);
    out.calls.push(call);
    out.dists.push(d);
    out.unfunded.push(1 - pic);
  }
  return out;
}

/** Sums commitPerYear · unit[age − 1] over all vintages alive in `year` (vintage v starts in v + 1). */
function superpose(
  unit: readonly number[],
  commitPerYear: number,
  yearsCommitting: number,
  year: number,
): number {
  let s = 0;
  for (let v = 0; v < yearsCommitting; v++) {
    const age = year - v;
    if (age >= 1 && age <= unit.length) s += commitPerYear * unit[age - 1]!;
  }
  return s;
}

/**
 * NAV of a programme with `yearsCommitting` equal commitments (one per year from year 1) for
 * years 1..horizon. Exact port of `pacing`.
 */
export function pacing(
  commitPerYear = 400_000,
  yearsCommitting = 6,
  horizon = 12,
  p: PacingFundParams = PACING_FUND_PARAMS,
): number[] {
  const single = unitVintage(p).nav;
  const total: number[] = [];
  for (let year = 1; year <= horizon; year++) {
    total.push(superpose(single, commitPerYear, yearsCommitting, year));
  }
  return total;
}

/** NAV of one vintage over the horizon (for stacked areas). */
export interface VintageSeries {
  /** Programme year in which the commitment was made (1-based). */
  vintage: number;
  /** NAV in years 1..horizon (0 before the vintage starts and after its life). */
  nav: number[];
}

/** NAV per vintage for years 1..horizon; the sum over vintages equals `pacing`. */
export function vintageNavs(
  commitPerYear = 400_000,
  yearsCommitting = 6,
  horizon = 12,
  p: PacingFundParams = PACING_FUND_PARAMS,
): VintageSeries[] {
  const single = unitVintage(p).nav;
  const out: VintageSeries[] = [];
  for (let v = 0; v < yearsCommitting; v++) {
    const nav: number[] = [];
    for (let year = 1; year <= horizon; year++) {
      const age = year - v;
      nav.push(age >= 1 && age <= single.length ? commitPerYear * single[age - 1]! : 0);
    }
    out.push({ vintage: v + 1, nav });
  }
  return out;
}

/**
 * Open (uncalled) commitments at the end of years 1..horizon. A vintage counts from its first
 * year until the end of its life; uncalled commitment left at the end of the life expires.
 */
export function unfundedSeries(
  commitPerYear = 400_000,
  yearsCommitting = 6,
  horizon = 12,
  p: PacingFundParams = PACING_FUND_PARAMS,
): number[] {
  const unit = unitVintage(p).unfunded;
  const out: number[] = [];
  for (let year = 1; year <= horizon; year++) {
    out.push(superpose(unit, commitPerYear, yearsCommitting, year));
  }
  return out;
}

/** Inputs of `pacingPlan`. */
export interface PacingPlanParams {
  /** Commitment per year. */
  commitPerYear: number;
  /** Number of yearly commitments, starting in year 1. */
  yearsCommitting: number;
  /** Years shown. */
  horizon: number;
  /** Total portfolio at year 0 (all in other assets). */
  portfolio: number;
  /** Yearly growth of the other (public) assets. */
  growthOther: number;
  /** Year of a market correction on the other assets; null = none. */
  shockYear: number | null;
  /** Size of the correction as a positive share (0.2 = −20 %). */
  shockDrop: number;
  /** Fund parameters of each vintage. */
  fund: PacingFundParams;
}

/** Planner defaults: USD 100 m portfolio, commitments every year, 5 % growth, no correction. */
export const DEFAULT_PACING_PLAN: Readonly<PacingPlanParams> = Object.freeze({
  commitPerYear: 4_000_000,
  yearsCommitting: 12,
  horizon: 12,
  portfolio: 100_000_000,
  growthOther: 0.05,
  shockYear: null,
  shockDrop: 0.2,
  fund: PACING_FUND_PARAMS,
});

/** One year of `pacingPlan`. */
export interface PacingYear {
  year: number;
  /** NAV of the private programme. */
  nav: number;
  /** Capital called this year (paid from other assets). */
  calls: number;
  /** Distributions this year (reinvested in other assets). */
  dists: number;
  /** Open commitments at year end. */
  unfunded: number;
  /** Other (public) assets at year end. */
  other: number;
  /** other + nav. */
  total: number;
  /** Private markets share nav / total (Infinity if total ≤ 0). */
  share: number;
}

/**
 * Year-by-year plan with a self-financing portfolio. Definition:
 * other_0 = portfolio; other_y = other_{y−1} · (1 + growthOther) · (1 − shockDrop if y = shockYear)
 * − calls_y + dists_y; total_y = other_y + nav_y; share_y = nav_y / total_y.
 * The correction hits only the other assets (private NAV unchanged): the denominator effect.
 */
export function pacingPlan(params: Partial<PacingPlanParams> = {}): PacingYear[] {
  const p: PacingPlanParams = { ...DEFAULT_PACING_PLAN, ...params };
  const unit = unitVintage(p.fund);
  const out: PacingYear[] = [];
  let other = p.portfolio;
  for (let year = 1; year <= p.horizon; year++) {
    const nav = superpose(unit.nav, p.commitPerYear, p.yearsCommitting, year);
    const calls = superpose(unit.calls, p.commitPerYear, p.yearsCommitting, year);
    const dists = superpose(unit.dists, p.commitPerYear, p.yearsCommitting, year);
    const unfunded = superpose(unit.unfunded, p.commitPerYear, p.yearsCommitting, year);
    const shock = p.shockYear === year ? 1 - p.shockDrop : 1;
    other = other * (1 + p.growthOther) * shock - calls + dists;
    const total = other + nav;
    out.push({
      year,
      nav,
      calls,
      dists,
      unfunded,
      other,
      total,
      share: total > 0 ? nav / total : Infinity,
    });
  }
  return out;
}

/** Highest private markets share over the plan (Infinity if the plan is not feasible). */
export function peakShare(plan: readonly PacingYear[]): number {
  let peak = 0;
  for (const y of plan) peak = Math.max(peak, y.share);
  return peak;
}

/**
 * Annual commitment whose peak private markets share over the horizon equals `targetPct`
 * (definition: max over years 1..horizon of nav / total in `pacingPlan`, so the share never
 * exceeds the target). The peak share rises monotonically with the commitment, so bisection
 * works. Returns 0 for a target ≤ 0 and null if the target cannot be reached.
 */
export function solveCommitment(
  targetPct: number,
  portfolio: number,
  growthOther: number,
  options: Partial<Omit<PacingPlanParams, 'commitPerYear' | 'portfolio' | 'growthOther'>> = {},
): number | null {
  if (targetPct <= 0) return 0;
  const f = (c: number): number =>
    peakShare(pacingPlan({ ...options, portfolio, growthOther, commitPerYear: c }));
  let lo = 0;
  let hi = Math.max(portfolio * targetPct, 1);
  let tries = 0;
  while (f(hi) < targetPct) {
    lo = hi;
    hi *= 2;
    if (++tries > 60) return null;
  }
  for (let i = 0; i < 200 && hi - lo > 1e-9 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < targetPct) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Denominator effect: new private markets share when the other assets fall by `drop`
 * (0.2 = −20 %) and the private NAV is unchanged: s / (s + (1 − s)(1 − drop)).
 */
export function denominatorEffect(shareBefore: number, drop: number): number {
  const rest = (1 - shareBefore) * (1 - drop);
  return shareBefore / (shareBefore + rest);
}
