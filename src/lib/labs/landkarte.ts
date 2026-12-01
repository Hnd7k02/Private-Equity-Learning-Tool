/**
 * Landkarte (module 01, docs/MASTER_PROMPT.md §8.12): the 2 × 2 map of asset classes and the
 * Public-vs-Private toggle card. Pure data and helpers; texts live in src/i18n/dict/landkarte.ts.
 *
 * The valuation sketch of the toggle card is an illustration of appraisal smoothing (no market
 * data): a jagged «daily price» path and the same path seen through quarterly appraisals that
 * only move part of the way towards the market each time.
 */
import { linePath, scaleLinear, type Point } from '@/lib/chart';

/* ---------- Asset-class map ---------- */

export type AssetCellId = 'pe' | 'credit' | 'real-equity' | 'real-debt';
export type Claim = 'equity' | 'debt';
export type Underlying = 'company' | 'real';

export interface AssetCell {
  id: AssetCellId;
  claim: Claim;
  underlying: Underlying;
  /** Sub-strategies shown as chips (dictionary keys `lk.sub.{key}`). */
  subs: string[];
  /** Module links. */
  modules: Array<{ slug: string; section: '1' | '2' | '3' | '4' }>;
}

/** Row-major order: Equity row first (Unternehmen, Sachwerte), then the Debt row. */
export const ASSET_CELLS: readonly AssetCell[] = [
  {
    id: 'pe',
    claim: 'equity',
    underlying: 'company',
    subs: ['venture', 'growth', 'buyout'],
    modules: [
      { slug: '07-spektrum', section: '1' },
      { slug: '04-buyout-lbo', section: '1' },
    ],
  },
  {
    id: 'real-equity',
    claim: 'equity',
    underlying: 'real',
    subs: ['infra', 'realestate'],
    modules: [
      { slug: '07-spektrum', section: '3' },
      { slug: '07-spektrum', section: '4' },
    ],
  },
  {
    id: 'credit',
    claim: 'debt',
    underlying: 'company',
    subs: ['directLending', 'mezzanine'],
    modules: [
      { slug: '08-private-credit', section: '1' },
      { slug: '08-private-credit', section: '2' },
    ],
  },
  {
    id: 'real-debt',
    claim: 'debt',
    underlying: 'real',
    subs: ['infraDebt', 'reDebt'],
    modules: [
      { slug: '08-private-credit', section: '1' },
      { slug: '07-spektrum', section: '3' },
    ],
  },
];

export function cellAt(claim: Claim, underlying: Underlying): AssetCell {
  return ASSET_CELLS.find((c) => c.claim === claim && c.underlying === underlying)!;
}

/** Arrow-key navigation in the 2 × 2 grid (row-major order). Returns the new index. */
export function gridMove(index: number, key: string, cols = 2, count = ASSET_CELLS.length): number {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const rows = Math.ceil(count / cols);
  let r = row;
  let c = col;
  if (key === 'ArrowRight') c = Math.min(cols - 1, col + 1);
  else if (key === 'ArrowLeft') c = Math.max(0, col - 1);
  else if (key === 'ArrowDown') r = Math.min(rows - 1, row + 1);
  else if (key === 'ArrowUp') r = Math.max(0, row - 1);
  else if (key === 'Home') return 0;
  else if (key === 'End') return count - 1;
  const next = r * cols + c;
  return next < count ? next : index;
}

/* ---------- Public vs. Private ---------- */

export type PpSide = 'public' | 'private';
export const PP_DIMENSIONS = [
  'liquiditaet',
  'bewertung',
  'information',
  'gebuehren',
  'zugang',
  'mindestbetraege',
  'kontrolle',
] as const;
export type PpDimension = (typeof PP_DIMENSIONS)[number];

/** Delay of the flip of row `i` in ms (a gentle cascade); 0 with reduced motion. */
export function flipDelay(i: number, reduced: boolean, step = 45): number {
  return reduced ? 0 : Math.max(0, i) * step;
}

/**
 * Illustrative market path (index start 100): a deterministic mix of waves, jagged on purpose.
 * Not data; only the shape matters.
 */
export function illustrativeMarket(n: number): number[] {
  const out: number[] = [];
  let v = 100;
  for (let i = 0; i < n; i++) {
    out.push(v);
    const step =
      1.1 * Math.sin(i * 1.71) +
      0.8 * Math.sin(i * 0.53 + 1.3) +
      0.6 * Math.sin(i * 4.9 + 0.4) +
      0.35 -
      (i > n * 0.45 && i < n * 0.62 ? 2.2 : 0);
    v = Math.max(40, v + step);
  }
  return out;
}

/**
 * Appraisal smoothing: a mark is set every `every` steps and moves only `alpha` of the way
 * towards the market value (the appraiser looks at past deals); in between it stays flat.
 */
export function appraisalMarks(market: number[], every: number, alpha: number): number[] {
  if (market.length === 0) return [];
  const a = Math.min(1, Math.max(0, alpha));
  const k = Math.max(1, Math.round(every));
  const out: number[] = [];
  let mark = market[0]!;
  for (let i = 0; i < market.length; i++) {
    if (i > 0 && i % k === 0) mark = a * market[i]! + (1 - a) * mark;
    out.push(mark);
  }
  return out;
}

/**
 * Standard deviation of the changes over `step` periods (how jumpy a path is), sampled at
 * 0, step, 2·step … so a quarterly series is compared quarter by quarter.
 */
export function changeVolatility(xs: number[], step = 1): number {
  const k = Math.max(1, Math.round(step));
  const pts = xs.filter((_, i) => i % k === 0);
  if (pts.length < 3) return 0;
  const d = pts.slice(1).map((x, i) => x - pts[i]!);
  const m = d.reduce((a, b) => a + b, 0) / d.length;
  return Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (d.length - 1));
}

/** Path of a series in a w × h box (shared y range for both series), optionally as steps. */
export function sketchPath(
  xs: number[],
  w: number,
  h: number,
  range: [number, number],
  steps = false,
  pad = 4,
): string {
  if (xs.length === 0) return '';
  const sx = scaleLinear([0, Math.max(1, xs.length - 1)], [pad, w - pad]);
  const sy = scaleLinear(range, [h - pad, pad]);
  const pts: Point[] = [];
  xs.forEach((v, i) => {
    if (steps && i > 0) pts.push([sx(i), sy(xs[i - 1]!)]);
    pts.push([sx(i), sy(v)]);
  });
  return linePath(pts);
}

/** Min and max of several series together (for a shared y range), padded by `pad` share. */
export function sharedRange(series: number[][], pad = 0.08): [number, number] {
  const all = series.flat();
  if (all.length === 0) return [0, 1];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = hi - lo || 1;
  return [lo - span * pad, hi + span * pad];
}
