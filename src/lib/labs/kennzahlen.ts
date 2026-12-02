/**
 * Pure helpers of the Kennzahlen-Labor (docs/MASTER_PROMPT.md §8.5, module 06) on top of the
 * calculation core: tab ids, defaults and ranges, presets, chart geometry (IRR curve, stacked
 * multiples bars, PME gauge) and series for the sparklines. No DOM; every number comes from
 * src/lib/pm.
 */
import {
  directAlpha,
  exampleFund,
  EXAMPLE_INDEX_RATE,
  fundKsPme,
  fundMultiplesSeries,
  indexSeries,
  subscriptionLine,
  timingCurve,
  timingIrr,
  type FundRow,
  type MultiplesPoint,
  type SubscriptionLineResult,
} from '@/lib/pm';
import { clamp, niceTicks } from '@/lib/chart';

/* ---------- Tabs ---------- */

export const KZ_TABS = ['timing', 'multiples', 'pme', 'subline'] as const;
export type KennzahlenTab = (typeof KZ_TABS)[number];

/** Initial tab from the figure prop (unknown or missing → «Timing»). */
export function parseTab(x: string | undefined | null): KennzahlenTab {
  return (KZ_TABS as readonly string[]).includes(x ?? '') ? (x as KennzahlenTab) : 'timing';
}

/* ---------- Defaults, ranges, presets ---------- */

/** Starting values (the reference examples of docs/reference/REFERENCE_VALUES.md §4). */
export const KZ_DEFAULTS = Object.freeze({
  /** Timing: gross multiple. */
  multiple: 2,
  /** Timing: holding period in years. */
  years: 3,
  /** DPI · RVPI · TVPI: highlighted fund year. */
  year: 7,
  /** PME: yearly return of the example index. */
  rate: EXAMPLE_INDEX_RATE,
  /** Subscription line: bridge in months. */
  delayMonths: 12,
  /** Subscription line: yearly cost of the line. */
  cost: 0.05,
});

/** Subscription-line deal of the reference: 2.0× after 5 years. */
export const SUBLINE_DEAL = Object.freeze({ multiple: 2, years: 5 });

/** Base of the timing cash flows (USD 100 in, multiple × 100 back), as in the reference. */
export const TIMING_BASE = 100;

export const KZ_RANGES = Object.freeze({
  multiple: { min: 1.2, max: 3, step: 0.1 },
  years: { min: 1, max: 10, step: 1 },
  rate: { min: 0, max: 0.15, step: 0.005 },
  delayMonths: { min: 0, max: 24, step: 1 },
  cost: { min: 0, max: 0.08, step: 0.0025 },
});

export interface TimingPreset {
  id: 'y3' | 'y7';
  multiple: number;
  years: number;
}
export const TIMING_PRESETS: readonly TimingPreset[] = Object.freeze([
  { id: 'y3', multiple: 2, years: 3 },
  { id: 'y7', multiple: 2, years: 7 },
]);

export interface YearPreset {
  id: 'early' | 'mid' | 'end';
  year: number;
}
export const YEAR_PRESETS: readonly YearPreset[] = Object.freeze([
  { id: 'early', year: 3 },
  { id: 'mid', year: 8 },
  { id: 'end', year: 12 },
]);

export interface RatePreset {
  id: 'flat' | 'example' | 'strong';
  rate: number;
}
export const RATE_PRESETS: readonly RatePreset[] = Object.freeze([
  { id: 'flat', rate: 0 },
  { id: 'example', rate: EXAMPLE_INDEX_RATE },
  { id: 'strong', rate: 0.12 },
]);

export interface LinePreset {
  id: 'none' | 'ref' | 'long';
  delayMonths: number;
  cost: number;
}
export const LINE_PRESETS: readonly LinePreset[] = Object.freeze([
  { id: 'none', delayMonths: 0, cost: 0.05 },
  { id: 'ref', delayMonths: 12, cost: 0.05 },
  { id: 'long', delayMonths: 24, cost: 0.08 },
]);

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

export function matchTimingPreset(multiple: number, years: number): TimingPreset['id'] | null {
  return TIMING_PRESETS.find((p) => near(p.multiple, multiple) && near(p.years, years))?.id ?? null;
}
export function matchYearPreset(year: number): YearPreset['id'] | null {
  return YEAR_PRESETS.find((p) => near(p.year, year))?.id ?? null;
}
export function matchRatePreset(rate: number): RatePreset['id'] | null {
  return RATE_PRESETS.find((p) => near(p.rate, rate))?.id ?? null;
}
/** «Ohne Linie» matches any cost (without a bridge the cost does not matter). */
export function matchLinePreset(delayMonths: number, cost: number): LinePreset['id'] | null {
  if (delayMonths === 0) return 'none';
  return LINE_PRESETS.find((p) => p.delayMonths === delayMonths && near(p.cost, cost))?.id ?? null;
}

/** Snaps a slider value to its step (removes float noise such as 0.07000000000000001). */
export function snap(v: number, r: { min: number; max: number; step: number }): number {
  const n = Math.round((clamp(v, r.min, r.max) - r.min) / r.step);
  return Number((r.min + n * r.step).toFixed(6));
}

/* ---------- Timing ---------- */

export interface TimingModel {
  /** Integer years 1..10 with their IRR (timingCurve of the core). */
  points: { years: number; irr: number }[];
  /** Dense samples of the same function for a smooth line; the dot uses polylineAt on these. */
  xs: number[];
  ys: number[];
  /** IRR at the chosen holding period. */
  irr: number;
  /** Profit per TIMING_BASE invested: the same for every holding period. */
  profit: number;
  /** Cash back per TIMING_BASE invested. */
  proceeds: number;
}

/** IRR curve of one multiple over 1..maxYears, sampled every `step` years. */
export function timingModel(
  multiple: number,
  years: number,
  maxYears = 10,
  step = 0.1,
): TimingModel {
  const xs: number[] = [];
  const ys: number[] = [];
  const n = Math.round((maxYears - 1) / step);
  for (let i = 0; i <= n; i++) {
    const x = Number((1 + i * step).toFixed(6));
    xs.push(x);
    ys.push(timingIrr(multiple, x));
  }
  return {
    points: timingCurve(multiple, maxYears),
    xs,
    ys,
    irr: timingIrr(multiple, years),
    profit: (multiple - 1) * TIMING_BASE,
    proceeds: multiple * TIMING_BASE,
  };
}

/**
 * Top of the IRR axis: 100 % up to a multiple of 2.0× (so 1.2× and 2.0× share one scale),
 * above that the next nice tick over the 1-year IRR.
 */
export function timingYMax(multiple: number): number {
  const top = multiple - 1;
  if (top <= 1) return 1;
  const ticks = niceTicks(0, top, 4);
  const last = ticks[ticks.length - 1]!;
  return last >= top - 1e-9 ? last : last + (ticks[1]! - ticks[0]!);
}

/* ---------- DPI · RVPI · TVPI ---------- */

/** Multiples of the example fund per year (rows of simulateFund). */
export function exampleMultiples(rows: readonly FundRow[] = exampleFund().rows): MultiplesPoint[] {
  return fundMultiplesSeries(rows);
}

/** First year in which `key` reaches `threshold` (e.g. DPI ≥ 1.0×), null if never. */
export function firstYearAtLeast(
  series: readonly MultiplesPoint[],
  key: 'dpi' | 'rvpi' | 'tvpi',
  threshold: number,
): number | null {
  return series.find((p) => p[key] >= threshold - 1e-12)?.t ?? null;
}

/** Nice upper end of the multiples axis (at least 1.0× so the «capital back» line shows). */
export function multiplesYMax(series: readonly MultiplesPoint[]): number {
  const max = Math.max(1, ...series.map((p) => p.tvpi));
  const ticks = niceTicks(0, max, 4);
  const last = ticks[ticks.length - 1]!;
  return last >= max - 1e-9 ? last : last + (ticks[1]! - ticks[0]!);
}

/**
 * Growth of bar i (0..1) when the bars build up one after the other: `p` runs 0→1 over the
 * whole animation, each bar takes `span` of it (staggered by year).
 */
export function staggered(p: number, i: number, n: number, span = 0.3): number {
  if (n <= 1) return clamp(p, 0, 1);
  const start = (i / (n - 1)) * (1 - span);
  return clamp((p - start) / span, 0, 1);
}

/** Interim net IRR of the fund in year t (null in year 1 or without sign change). */
export function interimIrr(rows: readonly FundRow[], t: number): number | null {
  return rows.find((r) => r.t === t)?.irr ?? null;
}

/* ---------- PME ---------- */

export interface PmeModel {
  /** Kaplan-Schoar PME (fundKsPme of the core). */
  pme: number;
  /** Distributions compounded with the index to the end plus the final NAV (USD). */
  fundValue: number;
  /** The same capital calls invested in the index, valued at the end (USD). */
  indexValue: number;
  /** Direct Alpha (continuously compounded excess return), null if the IRR does not exist. */
  directAlpha: number | null;
}

/**
 * PME of the example fund against an index growing at `rate`, with both sides in USD at the
 * valuation date: fundValue / indexValue equals the KS-PME (numerator and denominator of
 * ksPme multiplied by the final index level).
 */
export function pmeModel(rows: readonly FundRow[], rate: number): PmeModel {
  const calls = [0, ...rows.map((r) => r.call)];
  const dists = [0, ...rows.map((r) => r.lpDist)];
  const navEnd = rows.length > 0 ? rows[rows.length - 1]!.netNav : 0;
  const index = indexSeries(rate, rows.length);
  const iEnd = index[index.length - 1]!;
  let fundValue = navEnd;
  let indexValue = 0;
  for (let t = 0; t < calls.length; t++) {
    fundValue += (dists[t]! * iEnd) / index[t]!;
    indexValue += (calls[t]! * iEnd) / index[t]!;
  }
  return {
    pme: fundKsPme(rows, rate),
    fundValue,
    indexValue,
    directAlpha: directAlpha(calls, dists, navEnd, index),
  };
}

/**
 * Index return at which the KS-PME is exactly 1 (bisection on fundKsPme, which falls as the
 * index rises). Null if there is no crossing in [lo, hi].
 */
export function pmeBreakEven(rows: readonly FundRow[], lo = 0, hi = 0.5): number | null {
  let a = lo;
  let b = hi;
  const f = (r: number) => fundKsPme(rows, r) - 1;
  let fa = f(a);
  const fb = f(b);
  if (fa === 0) return a;
  if (fa * fb > 0) return null;
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fm === 0 || b - a < 1e-10) return m;
    if (fa * fm < 0) b = m;
    else {
      a = m;
      fa = fm;
    }
  }
  return (a + b) / 2;
}

/** KS-PME over a range of index returns (sparkline and table). */
export function pmeSeries(
  rows: readonly FundRow[],
  from = KZ_RANGES.rate.min,
  to = KZ_RANGES.rate.max,
  step = 0.01,
): { rate: number; pme: number }[] {
  const out: { rate: number; pme: number }[] = [];
  const n = Math.round((to - from) / step);
  for (let i = 0; i <= n; i++) {
    const rate = Number((from + i * step).toFixed(6));
    out.push({ rate, pme: fundKsPme(rows, rate) });
  }
  return out;
}

/** Gauge scale: 1.0 sits at 12 o'clock; the example fund spans about 0.84–1.67 on the slider. */
export const PME_GAUGE = Object.freeze({ min: 0.3, max: 1.7 });

/**
 * Needle angle in degrees for a PME value: −90 (left end, gauge min) … 0 (top, 1.0) … +90
 * (right end, gauge max). Clamped to the scale.
 */
export function gaugeAngle(value: number, min = PME_GAUGE.min, max = PME_GAUGE.max): number {
  if (!Number.isFinite(value)) return -90;
  const k = clamp((value - min) / (max - min), 0, 1);
  return -90 + 180 * k;
}

/** Point on a circle: angle 0 = straight up, positive = clockwise (SVG y points down). */
export function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
}

/** SVG arc path from angle a0 to a1 (degrees, a0 < a1, clockwise) on radius r. */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)}A${r},${r} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
}

/* ---------- Subscription line ---------- */

/** subscriptionLine of the core for a bridge in months on the reference deal (2.0×, 5 years). */
export function subLine(delayMonths: number, cost: number): SubscriptionLineResult {
  return subscriptionLine({
    delayYears: delayMonths / 12,
    cost,
    multiple: SUBLINE_DEAL.multiple,
    years: SUBLINE_DEAL.years,
  });
}

/** IRR and multiple with the line over bridges of 0..maxMonths (sparklines and table). */
export function subLineSeries(
  cost: number,
  maxMonths = KZ_RANGES.delayMonths.max,
  step = 1,
): { months: number; irrWith: number; moicWith: number }[] {
  const out: { months: number; irrWith: number; moicWith: number }[] = [];
  for (let m = 0; m <= maxMonths; m += step) {
    const r = subLine(m, cost);
    out.push({ months: m, irrWith: r.irrWith, moicWith: r.moicWith });
  }
  return out;
}
