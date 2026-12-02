/**
 * Fund-Zeitraffer (docs/MASTER_PROMPT.md §8.1): pure logic behind the light hero card on the
 * home page and in module 03. Fed by `exampleFund()` (simulateFund of the example fund).
 *
 * Position model: `pos` runs continuously from 0 (commitment) to `life` (end of the fund). The
 * J-curve is drawn up to `pos`, the scrubber sits at `pos`, and the KPIs show the year whose
 * column the scrubber is in (`activeYear`, the end-of-year values of that year). During playback
 * the KPI year changes every 10 s / 12 ≈ 833 ms; the ticker rolls the numbers in 680 ms, so they
 * arrive together with the line at the year end.
 */
import { clamp } from '@/lib/chart';
import type { FundResult, FundRow } from '@/lib/pm';
import { cumulativeSeries, type Margins } from './fundchart';

/** Playback length for the whole fund life (12 years in 10 seconds). */
export const ZR_PLAY_MS = 10_000;

/** Year shown when the card loads (mid-way: the dive is visible, the rest dimmed). */
export const ZR_START_YEAR = 7;

export type PhaseId = 'calls' | 'trough' | 'exits' | 'balance';

export interface Phase {
  id: PhaseId;
  /** First and last year of the phase (inclusive). */
  from: number;
  to: number;
  /** Year the phase button jumps to (the key year of the phase). */
  jump: number;
}

/**
 * The four phases from the core results: calls until the year before the trough, the trough and
 * the year after, exits up to break-even, balance until the end. For the example fund this gives
 * J1–3 · J4–5 · J6–8 · J9–12 (MASTER_PROMPT §8.1).
 */
export function zrPhases(r: FundResult): Phase[] {
  const life = r.rows.length;
  // the trough phase needs two years and the exits at least one after it
  const tr = clamp(r.summary.trough.year, 2, Math.max(2, life - 3));
  const be = clamp(r.summary.breakEvenYear ?? life - 1, tr + 2, Math.max(tr + 2, life - 1));
  return [
    { id: 'calls', from: 1, to: tr - 1, jump: tr - 1 },
    { id: 'trough', from: tr, to: tr + 1, jump: tr },
    { id: 'exits', from: tr + 2, to: be, jump: be },
    { id: 'balance', from: be + 1, to: life, jump: life },
  ];
}

/** Phase that contains `year` (the last phase for anything beyond). */
export function phaseOf(year: number, phases: readonly Phase[]): Phase {
  return phases.find((p) => year >= p.from && year <= p.to) ?? phases[phases.length - 1]!;
}

/** Year (1..life) whose column the scrubber at `pos` is in; a whole number stays itself. */
export function activeYear(pos: number, life: number): number {
  return clamp(Math.ceil(pos - 1e-9), 1, life);
}

/** Playback step: advances `pos` by `dtMs` at `life` years per `playMs`, capped at `life`. */
export function advance(pos: number, dtMs: number, life: number, playMs = ZR_PLAY_MS): number {
  return Math.min(life, pos + (Math.max(0, dtMs) * life) / playMs);
}

export type PlayState = 'idle' | 'playing' | 'paused';
export type PlayEvent = 'toggle' | 'end' | 'seek';

/**
 * Play button state machine: idle → playing (from 0) → paused → playing (resume) → … → idle at
 * the end. Seeking (slider, phase, tap) stops playback; the next play starts from 0 again.
 */
export function nextPlayState(s: PlayState, e: PlayEvent): PlayState {
  if (e === 'end' || e === 'seek') return 'idle';
  return s === 'playing' ? 'paused' : 'playing';
}

/** Where playback starts: resume from a pause, otherwise from the commitment (year 0). */
export function playStart(s: PlayState, pos: number): number {
  return s === 'paused' ? pos : 0;
}

/** KPI values of one year. */
export interface ZrKpis {
  year: number;
  dpi: number;
  tvpi: number;
  /** Interim net IRR, NaN where the core has none (year 1). */
  irr: number;
  cumNet: number;
}

export function zrKpis(rows: readonly FundRow[], year: number): ZrKpis {
  const r = rows[clamp(year, 1, rows.length) - 1]!;
  return { year: r.t, dpi: r.dpi, tvpi: r.tvpi, irr: r.irr ?? Number.NaN, cumNet: r.cumNet };
}

/** Series for the chart, index = year (cum and nav have t = 0 at index 0). */
export interface ZrSeries {
  life: number;
  cum: number[];
  nav: number[];
  calls: number[];
  dists: number[];
}

export function zrSeries(r: FundResult): ZrSeries {
  return {
    life: r.rows.length,
    cum: cumulativeSeries(r.rows.map((x) => x.cumNet)),
    nav: cumulativeSeries(r.rows.map((x) => x.netNav)),
    calls: r.rows.map((x) => x.call),
    dists: r.rows.map((x) => x.lpDist),
  };
}

/** Chart size from the measured width: shorter on phones, compact variant a bit lower. */
export function zrLayout(width: number, compact = false): { height: number; margins: Margins } {
  const narrow = width < 560;
  const h = narrow ? width * 0.9 : width * (compact ? 0.4 : 0.36);
  return {
    height: Math.round(clamp(h, narrow ? 290 : 300, compact ? 360 : 400)),
    margins: { top: 34, right: narrow ? 10 : 16, bottom: 28, left: narrow ? 38 : 46 },
  };
}

/* ---------- Phase D: intro, labels with leader lines ---------- */

/** Length of the intro that draws the fund from the commitment to the start year. */
export const ZR_INTRO_MS = 2100;

/** Intro duration for a target year: 2.1 s for the start year, scaled, 1.2–3 s. */
export function introDuration(target: number, start = ZR_START_YEAR): number {
  return clamp((ZR_INTRO_MS * target) / Math.max(1, start), 1200, 3000);
}

/** Position of the intro after `elapsed` ms: easeInOutCubic from 0 to `target`. */
export function introPos(elapsed: number, target: number, duration: number): number {
  const k = clamp(duration > 0 ? elapsed / duration : 1, 0, 1);
  const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  return target * e;
}

/** True when the bar of `year` has grown in during the intro (its column has started). */
export function barShown(year: number, pos: number): boolean {
  return pos >= year - 1 + 0.15;
}

/** Point in chart pixels. */
type Pt = readonly [number, number];
interface LBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type LeaderSide = 'right' | 'left' | 'center';

export interface LeaderRequest {
  /** Anchor (centre of the marker dot) and its radius. */
  ax: number;
  ay: number;
  r: number;
  /** Label sizes in order of preference (e.g. two lines, then one line). */
  sizes: readonly { w: number; h: number }[];
  /** Area the label must stay inside. */
  area: { x0: number; x1: number; y0: number; y1: number };
  /** Preferred vertical side. */
  dir: 'below' | 'above';
  /** Candidate horizontal sides in order of preference. */
  sides?: readonly LeaderSide[];
  /** Horizontal distance from the anchor to the near label edge, vertical offset of the elbow. */
  dx?: number;
  dy?: number;
  /** Boxes to keep clear of (another label), with `gap` px. */
  avoid?: readonly LBox[];
  gap?: number;
  /** Polyline the label must not touch (the J-curve in pixels). */
  avoidLine?: readonly Pt[];
  /** Vertical lines (x) the label keeps 8 px away from (the scrubber). */
  avoidX?: readonly number[];
  /** Vertical sides to try (default: the preferred one, then the other). */
  vertical?: readonly ('below' | 'above')[];
}

export interface LeaderLabel {
  box: LBox;
  /** Leader polyline from the dot edge to the label edge. */
  path: string;
  /** Length of the leader in px (for the draw animation). */
  len: number;
  side: LeaderSide;
  dir: 'below' | 'above';
  /** Index into `sizes` that was used. */
  size: number;
  /** True when every constraint holds. */
  clear: boolean;
}

function hitsLine(points: readonly Pt[], b: LBox, pad = 3): boolean {
  const hit = (x: number, y: number) =>
    x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i]!;
    if (hit(x, y)) return true;
    const q = points[i + 1];
    if (q && hit((x + q[0]) / 2, (y + q[1]) / 2)) return true;
  }
  return false;
}

const overlaps = (a: LBox, b: LBox, gap: number) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

/** Geometry of one candidate: label box and an elbow leader (45° diagonal, then horizontal). */
export function leaderCandidate(
  ax: number,
  ay: number,
  r: number,
  w: number,
  h: number,
  side: LeaderSide,
  dir: 'below' | 'above',
  dx: number,
  dy: number,
): { box: LBox; path: string; len: number } {
  const sy = dir === 'below' ? 1 : -1;
  const e = (r + 2) / Math.SQRT2;
  if (side === 'center') {
    const y0 = ay + sy * (r + 2);
    const y1 = ay + sy * (r + 2 + Math.max(8, dy - h / 2));
    const box = { x: ax - w / 2, y: sy > 0 ? y1 : y1 - h, w, h };
    return {
      box,
      path: `M${ax.toFixed(1)},${y0.toFixed(1)}L${ax.toFixed(1)},${y1.toFixed(1)}`,
      len: Math.abs(y1 - y0),
    };
  }
  const sx = side === 'right' ? 1 : -1;
  const k = Math.max(e + 4, Math.min(dy, dx - 6));
  const ex = ax + sx * k;
  const ey = ay + sy * k;
  const lx = ax + sx * dx;
  const box = { x: sx > 0 ? lx : lx - w, y: ey - h / 2, w, h };
  const path =
    `M${(ax + sx * e).toFixed(1)},${(ay + sy * e).toFixed(1)}` +
    `L${ex.toFixed(1)},${ey.toFixed(1)}L${lx.toFixed(1)},${ey.toFixed(1)}`;
  return { box, path, len: (k - e) * Math.SQRT2 + (dx - k) };
}

/**
 * Places a label with a leader line next to a marker: tries the sizes in order and, for each,
 * the vertical directions and sides; the first spot inside the area that keeps clear of the other
 * labels, the curve and the scrubber wins. Without a clear spot: the first spot inside the area
 * clear of boxes, else the preferred spot clamped into the area (`clear: false`).
 */
export function leaderLabel(q: LeaderRequest): LeaderLabel {
  const { ax, ay, r, sizes, area } = q;
  const sides = q.sides ?? (['right', 'left', 'center'] as const);
  const vertical = q.vertical ?? [q.dir, q.dir === 'below' ? 'above' : 'below'];
  const dx = q.dx ?? 40;
  const dy = q.dy ?? 22;
  const gap = q.gap ?? 6;
  const inside = (b: LBox) =>
    b.x >= area.x0 - 0.5 && b.x + b.w <= area.x1 + 0.5 && b.y >= area.y0 && b.y + b.h <= area.y1;
  const clearOfX = (b: LBox) => (q.avoidX ?? []).every((x) => x < b.x - 8 || x > b.x + b.w + 8);
  const clearOfBoxes = (b: LBox) => (q.avoid ?? []).every((o) => !overlaps(b, o, gap));
  let soft: LeaderLabel | null = null;
  for (let si = 0; si < sizes.length; si++) {
    const { w, h } = sizes[si]!;
    for (const v of vertical) {
      for (const side of sides) {
        const c = leaderCandidate(ax, ay, r, w, h, side, v, dx, dy);
        if (!inside(c.box) || !clearOfBoxes(c.box)) continue;
        const res = { ...c, side, dir: v, size: si };
        if (clearOfX(c.box) && !hitsLine(q.avoidLine ?? [], c.box)) return { ...res, clear: true };
        soft ??= { ...res, clear: false };
      }
    }
  }
  if (soft) return soft;
  const { w, h } = sizes[0]!;
  const c = leaderCandidate(ax, ay, r, w, h, sides[0]!, q.dir, dx, dy);
  const bx = clamp(c.box.x, area.x0, Math.max(area.x0, area.x1 - w));
  const by = clamp(c.box.y, area.y0, Math.max(area.y0, area.y1 - h));
  return {
    box: { x: bx, y: by, w, h },
    path: c.path,
    len: c.len,
    side: sides[0]!,
    dir: q.dir,
    size: 0,
    clear: false,
  };
}

/** Left edge of the year tooltip: right of the guide, flipped left beyond 62 % of the width. */
export function tooltipLeft(x: number, width: number, tipW = 232, offset = 16): number {
  const left = x > width * 0.62 ? x - offset - tipW : x + offset;
  return clamp(left, 0, Math.max(0, width - tipW));
}
