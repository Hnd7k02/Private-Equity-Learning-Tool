/**
 * Pure logic of the lab «pacing» (docs/MASTER_PROMPT.md §8.8): Pacing-Planer. State, scenarios,
 * the plan from the calculation core (pacingPlan, vintageNavs, solveCommitment), stacked vintage
 * areas, the denominator effect of a market correction and the text for «Was du siehst».
 * No DOM; the island src/components/islands/PacingLab.tsx renders it.
 */
import { pacing as pcDict } from '@/i18n/dict/pacing';
import { translator } from '@/i18n/types';
import { derive, type TipData } from './chart-tip';
import {
  DEFAULT_PACING_PLAN,
  denominatorEffect,
  pacingPlan,
  peakShare,
  solveCommitment,
  vintageNavs,
  type PacingYear,
} from '@/lib/pm';
import { fmtMoneyAuto, fmtNumber, fmtPct, fmtPp, fmtYear } from '@/lib/format';

/** State of the planner. Shares as fractions. */
export interface PacingLabState {
  /** Total portfolio at the start (USD). */
  portfolio: number;
  /** Target private markets share. */
  target: number;
  /** Yearly growth of the rest of the portfolio. */
  growth: number;
  /** Annual commitment as a share of the start portfolio (the model scales with the portfolio). */
  commitRate: number;
  /** Market correction on the rest of the portfolio. */
  shock: boolean;
  /** Year of the correction (1..horizon). */
  shockYear: number;
}

/** Years shown and years with a commitment (one per year, DEFAULT_PACING_PLAN). */
export const PACING_HORIZON = DEFAULT_PACING_PLAN.horizon;
/** Size of the correction (0.2 = −20 %, DEFAULT_PACING_PLAN). */
export const SHOCK_DROP = DEFAULT_PACING_PLAN.shockDrop;

export const PACING_RANGES = {
  portfolio: { min: 10_000_000, max: 500_000_000, step: 5_000_000 },
  target: { min: 0.05, max: 0.3, step: 0.005 },
  growth: { min: 0, max: 0.08, step: 0.005 },
  commitRate: { min: 0.005, max: 0.12, step: 0.001 },
  shockYear: { min: 1, max: PACING_HORIZON, step: 1 },
} as const;

/** Commitment of the default plan as a share of its portfolio (USD 4 Mio. of USD 100 Mio.). */
export const BASE_COMMIT_RATE = DEFAULT_PACING_PLAN.commitPerYear / DEFAULT_PACING_PLAN.portfolio;
/** Target share of the basis scenario. */
export const BASE_TARGET = 0.15;
/** Default year of the correction. */
export const BASE_SHOCK_YEAR = 6;

export type PacingScenarioId = 'basis' | 'over' | 'vorsichtig' | 'korrektur';

/** Scenario settings; the portfolio size stays as the user set it (the shares do not depend on it). */
export type PacingScenario = Omit<PacingLabState, 'portfolio'>;

const BASIS: PacingScenario = {
  target: BASE_TARGET,
  growth: DEFAULT_PACING_PLAN.growthOther,
  commitRate: BASE_COMMIT_RATE,
  shock: false,
  shockYear: BASE_SHOCK_YEAR,
};

/** Basis (default plan) · Overcommitment (twice the commitment) · Zu vorsichtig (half) · Börsenkorrektur. */
export const PACING_SCENARIOS: Readonly<Record<PacingScenarioId, Readonly<PacingScenario>>> = {
  basis: BASIS,
  over: { ...BASIS, commitRate: BASE_COMMIT_RATE * 2 },
  vorsichtig: { ...BASIS, commitRate: BASE_COMMIT_RATE / 2 },
  korrektur: { ...BASIS, shock: true },
};

export const PACING_SCENARIO_IDS = Object.keys(PACING_SCENARIOS) as PacingScenarioId[];

/** Initial state: the default plan (USD 100 Mio., USD 4 Mio. per year, 5 % growth). */
export const PACING_INITIAL: Readonly<PacingLabState> = {
  ...BASIS,
  portfolio: DEFAULT_PACING_PLAN.portfolio,
};

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function matchPacingScenario(s: PacingLabState): PacingScenarioId | null {
  for (const id of PACING_SCENARIO_IDS) {
    const c = PACING_SCENARIOS[id];
    if (
      close(c.target, s.target) &&
      close(c.growth, s.growth) &&
      close(c.commitRate, s.commitRate) &&
      c.shock === s.shock &&
      (!s.shock || c.shockYear === s.shockYear)
    ) {
      return id;
    }
  }
  return null;
}

/** Amount in USD millions for KPI tiles: 4_000_000 → «4.0», 400_000 → «0.40». */
export function mioValue(v: number): string {
  return fmtNumber(v / 1e6, 'de', { digits: Math.abs(v) < 1e6 ? 2 : 1 });
}

/** Annual commitment in USD. */
export function commitOf(s: PacingLabState): number {
  return s.commitRate * s.portfolio;
}

/** Year-by-year plan (pacingPlan) for the state; `withShock` false gives the path without it. */
export function planOf(s: PacingLabState, withShock = s.shock): PacingYear[] {
  return pacingPlan({
    commitPerYear: commitOf(s),
    yearsCommitting: PACING_HORIZON,
    horizon: PACING_HORIZON,
    portfolio: s.portfolio,
    growthOther: s.growth,
    shockYear: withShock ? s.shockYear : null,
    shockDrop: SHOCK_DROP,
  });
}

/**
 * Cumulative NAV per vintage for the stacked areas: stacks[v][t] = NAV of vintages 1..v+1 at the
 * end of year t (t = 0..horizon, year 0 = 0). The top stack equals the programme NAV.
 */
export function vintageStacks(s: PacingLabState): number[][] {
  const series = vintageNavs(commitOf(s), PACING_HORIZON, PACING_HORIZON);
  const out: number[][] = [];
  let below = new Array<number>(PACING_HORIZON + 1).fill(0);
  for (const v of series) {
    const row = [0, ...v.nav].map((x, t) => below[t]! + x);
    out.push(row);
    below = row;
  }
  return out;
}

export interface PacingSummary {
  commit: number;
  peakShare: number;
  peakYear: number;
  lastShare: number;
  lastYear: number;
  peakUnfunded: number;
  peakUnfundedYear: number;
  peakNav: number;
  /** peakShare − target. */
  gap: number;
}

export function pacingSummary(s: PacingLabState, plan: readonly PacingYear[]): PacingSummary {
  const peak = peakShare(plan);
  const peakRow = plan.find((y) => y.share === peak) ?? plan[0]!;
  let uf = plan[0]!;
  for (const y of plan) if (y.unfunded > uf.unfunded) uf = y;
  const last = plan[plan.length - 1]!;
  return {
    commit: commitOf(s),
    peakShare: peak,
    peakYear: peakRow.year,
    lastShare: last.share,
    lastYear: last.year,
    peakUnfunded: uf.unfunded,
    peakUnfundedYear: uf.year,
    peakNav: plan.reduce((m, y) => Math.max(m, y.nav), 0),
    gap: peak - s.target,
  };
}

/** Denominator effect in the year of the correction. */
export interface ShockInfo {
  year: number;
  /** Share in that year with and without the correction. */
  shareWith: number;
  shareWithout: number;
  /** shareWith − shareWithout (percentage points as a fraction). */
  jump: number;
  /** Share the year before. */
  shareBefore: number;
  /** denominatorEffect(shareWithout, drop): the textbook formula for comparison. */
  formula: number;
  /** Peak share with and without the correction. */
  peakWith: number;
  peakWithout: number;
}

export function shockInfo(s: PacingLabState): ShockInfo | null {
  if (!s.shock) return null;
  const withS = planOf(s, true);
  const without = planOf(s, false);
  const i = Math.min(Math.max(1, s.shockYear), PACING_HORIZON) - 1;
  const a = withS[i]!;
  const b = without[i]!;
  return {
    year: a.year,
    shareWith: a.share,
    shareWithout: b.share,
    jump: a.share - b.share,
    shareBefore: i > 0 ? withS[i - 1]!.share : 0,
    formula: denominatorEffect(b.share, SHOCK_DROP),
    peakWith: peakShare(withS),
    peakWithout: peakShare(without),
  };
}

/**
 * Commitment rate whose peak share equals the target (solveCommitment, planned without a
 * correction), clamped to the slider range; null if the target cannot be reached.
 */
export function solveRate(s: PacingLabState): number | null {
  const c = solveCommitment(s.target, s.portfolio, s.growth, {
    yearsCommitting: PACING_HORIZON,
    horizon: PACING_HORIZON,
  });
  if (c === null || !Number.isFinite(c)) return null;
  const r = c / s.portfolio;
  if (r > PACING_RANGES.commitRate.max + 1e-12) return null;
  return Math.max(PACING_RANGES.commitRate.min, r);
}

/** Status of the peak against the target (tolerance half a percentage point). */
export type TargetStatus = 'over' | 'under' | 'on';

export function targetStatus(peak: number, target: number, tol = 0.005): TargetStatus {
  if (peak > target + tol) return 'over';
  if (peak < target - tol) return 'under';
  return 'on';
}

export type PacingTextKey =
  | 'pc.see.over'
  | 'pc.see.under'
  | 'pc.see.on'
  | 'pc.see.overShock'
  | 'pc.see.ramp'
  | 'pc.see.shock'
  | 'pc.see.shockHint';

export interface PacingTextLine {
  key: PacingTextKey;
  vars?: Record<string, string>;
}

/** Sentences for «Was du siehst» (numbers from the plan via the format helpers). */
export function pacingText(s: PacingLabState, plan: readonly PacingYear[]): PacingTextLine[] {
  const sum = pacingSummary(s, plan);
  const out: PacingTextLine[] = [];
  const status = targetStatus(sum.peakShare, s.target);
  const vars = {
    peak: fmtPct(sum.peakShare, 1),
    year: fmtYear(sum.peakYear),
    target: fmtPct(s.target, 1),
    commit: fmtMoneyAuto(sum.commit),
  };
  const sh = shockInfo(s);
  if (sh && status === 'over') {
    out.push({ key: 'pc.see.overShock', vars: { ...vars, without: fmtPct(sh.peakWithout, 1) } });
  } else {
    out.push({ key: `pc.see.${status}`, vars });
  }
  out.push({
    key: 'pc.see.ramp',
    vars: { unfunded: fmtMoneyAuto(sum.peakUnfunded), year: fmtYear(sum.peakUnfundedYear) },
  });
  if (sh) {
    out.push({
      key: 'pc.see.shock',
      vars: {
        year: fmtYear(sh.year),
        drop: fmtPct(-SHOCK_DROP, 0),
        jump: fmtPp(sh.jump, 1),
        share: fmtPct(sh.shareWith, 1),
      },
    });
  } else {
    out.push({ key: 'pc.see.shockHint', vars: { drop: fmtPct(-SHOCK_DROP, 0) } });
  }
  return out;
}

/**
 * Year under the pointer for the year read-out: px on an axis from x0 (year 0) to x1 (year
 * `horizon`), rounded and clamped to [min, horizon].
 */
export function nearestYear(px: number, x0: number, x1: number, horizon: number, min = 1): number {
  if (!(x1 > x0)) return min;
  const y = Math.round(((px - x0) / (x1 - x0)) * horizon);
  return Math.min(horizon, Math.max(min, y));
}

/** Left edge of a read-out box of width `w` next to `x`: right of it, or left when it would overflow. */
export function tipLeft(x: number, w: number, lo: number, hi: number, gap = 12): number {
  if (x + gap + w <= hi) return x + gap;
  return Math.max(lo, x - gap - w);
}

/* ---------- Tooltip per year with the derivation ---------- */

const tq = translator(pcDict, 'de');

/**
 * Tooltip of plan year `year` (1 … horizon): NAV of the programme, the total portfolio, the
 * target as an amount and the open commitments, with «Quote = NAV ÷ Portfolio». In USD Mio.,
 * values from pacingPlan.
 */
export function pacingTip(s: PacingLabState, plan: readonly PacingYear[], year: number): TipData {
  const y = plan[year - 1]!;
  return {
    title: tq('pc.tip.title', { year: fmtYear(year) }),
    rows: [
      { label: tq('pc.tip.nav'), value: mioValue(y.nav), tone: 'teal' },
      { label: tq('pc.tip.total'), value: mioValue(y.total) },
      { label: tq('pc.tip.target'), value: mioValue(y.total * s.target), tone: 'muted' },
      { label: tq('pc.tip.unfunded'), value: mioValue(y.unfunded), tone: 'warn' },
      { label: tq('pc.tip.share'), value: fmtPct(y.share, 1), tone: 'teal' },
    ],
    derivation: derive(mioValue(y.nav), '/', mioValue(y.total), '=', fmtPct(y.share, 1)),
  };
}
