/**
 * Shared geometry of the fund charts (Fund-Zeitraffer §8.1 and J-Kurven-Labor §8.2): a year axis
 * 0..life where the column of year t spans [t − 1, t] (calls below, distributions above the zero
 * line, centred in the column) and cumulative curves with one point per year end (t = 0 is the
 * commitment, value 0). Curves are drawn as a monotone cubic through the year-end points, sampled
 * densely; markers and the scrubber dot use `polylineAt` on the same samples, so they sit exactly
 * on the drawn line. Pure functions, no DOM.
 */
import { clamp, niceStep, polylineAt, scaleLinear, type Point, type Scale } from '@/lib/chart';
import { MINUS, fmtMoney, fmtNumber, fmtPct } from '@/lib/format';
import type { Lang } from '@/i18n/types';

/** Margins of a plot inside its SVG (CSS pixels, the viewBox is the measured width). */
export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Plot area: x0..x1 left to right, y0 (top) .. y1 (bottom). */
export interface PlotArea {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export function plotArea(width: number, height: number, m: Margins): PlotArea {
  return {
    x0: m.left,
    x1: Math.max(m.left + 1, width - m.right),
    y0: m.top,
    y1: Math.max(m.top + 1, height - m.bottom),
  };
}

/** Year scale: year 0 at the left edge of the plot, `life` at the right edge. */
export function yearScale(life: number, area: PlotArea): Scale {
  return scaleLinear([0, Math.max(life, 1e-9)], [area.x0, area.x1]);
}

/** Value axis that always contains 0, with nice ticks and the domain snapped to the tick step. */
export interface ValueAxis {
  lo: number;
  hi: number;
  step: number;
  ticks: number[];
}

/**
 * Nice value axis around all given values (and 0). `count` ≈ number of intervals.
 * A tiny span (all values ≈ 0) falls back to ±1 so the scale never degenerates.
 */
export function valueAxis(values: readonly number[], count = 4): ValueAxis {
  let min = 0;
  let max = 0;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (max - min < 1e-9) {
    min = -1;
    max = 1;
  }
  const step = niceStep(max - min, count);
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const ticks: number[] = [];
  const n = Math.round((hi - lo) / step);
  for (let i = 0; i <= n; i++) ticks.push(Number((lo + i * step).toFixed(6)));
  return { lo, hi, step, ticks };
}

/**
 * Lower domain end that leaves `needPx` pixels between `minValue` (the trough) and the bottom of a
 * plot `plotPx` high, so the trough label fits below it. Solves (min − lo′)·plotPx/(hi − lo′) ≥ need
 * for lo′; returns `lo` itself when there is room already.
 */
export function padBelow(
  lo: number,
  hi: number,
  minValue: number,
  needPx: number,
  plotPx: number,
): number {
  const k = plotPx > 0 ? needPx / plotPx : 0;
  if (!(k > 0) || k >= 0.5) return lo;
  return Math.min(lo, (minValue - k * hi) / (1 - k));
}

/** Years that get a label on the x axis: every year, or every 2nd/3rd one when it gets tight. */
export function yearTicks(life: number, plotWidth: number, minGap = 30): number[] {
  const L = Math.max(1, Math.round(life));
  const per = plotWidth / L;
  const every = per >= minGap ? 1 : per * 2 >= minGap ? 2 : per * 3 >= minGap ? 3 : 5;
  const out: number[] = [];
  for (let t = 0; t <= L; t += every) out.push(t);
  if (out[out.length - 1] !== L && every > 1) {
    // keep the last year; drop the previous label if the two would touch
    if (out.length > 1 && (L - out[out.length - 1]!) * per < minGap) out.pop();
    out.push(L);
  }
  return out;
}

/** Rectangle of a bar in the column of year t (centred at t − 0.5); value < 0 goes down. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function columnBar(
  t: number,
  value: number,
  sx: Scale,
  sy: Scale,
  widthShare = 0.56,
  maxWidth = 34,
): Rect {
  const band = Math.abs(sx(1) - sx(0));
  const w = Math.max(1, Math.min(maxWidth, band * widthShare));
  const cx = sx(t - 0.5);
  const y0 = sy(0);
  const yv = sy(value);
  return { x: cx - w / 2, y: Math.min(y0, yv), w, h: Math.abs(yv - y0) };
}

/** Year column (1..life) under a pixel x (for a tap on the chart). */
export function yearAtX(px: number, sx: Scale, life: number): number {
  return clamp(Math.ceil(sx.invert(px) - 1e-9), 1, Math.max(1, Math.round(life)));
}

/** Nearest year end (0..life) to a pixel x (for dragging the scrubber). */
export function yearEndAtX(px: number, sx: Scale, life: number): number {
  return clamp(Math.round(sx.invert(px)), 0, Math.max(1, Math.round(life)));
}

/**
 * Monotone cubic interpolation (Fritsch–Carlson) through (i, ys[i]), sampled with `perSegment`
 * steps per interval. Between two data points the curve never leaves their range, so the minimum
 * of the drawn curve is the minimum of the data (the trough stays at its year) and a zero crossing
 * lies in the year where the data cross zero.
 */
export function monotoneSample(ys: readonly number[], perSegment = 12): Point[] {
  const n = ys.length;
  if (n === 0) return [];
  if (n === 1) return [[0, ys[0]!]];
  const d: number[] = [];
  for (let k = 0; k < n - 1; k++) d.push(ys[k + 1]! - ys[k]!);
  const m: number[] = new Array<number>(n).fill(0);
  m[0] = d[0]!;
  m[n - 1] = d[n - 2]!;
  for (let k = 1; k < n - 1; k++) {
    const a = d[k - 1]!;
    const b = d[k]!;
    m[k] = a * b <= 0 ? 0 : (a + b) / 2;
  }
  for (let k = 0; k < n - 1; k++) {
    const dk = d[k]!;
    if (dk === 0) {
      m[k] = 0;
      m[k + 1] = 0;
      continue;
    }
    const a = m[k]! / dk;
    const b = m[k + 1]! / dk;
    if (a < 0) m[k] = 0;
    if (b < 0) m[k + 1] = 0;
    const s = a * a + b * b;
    if (s > 9) {
      const tau = 3 / Math.sqrt(s);
      m[k] = tau * a * dk;
      m[k + 1] = tau * b * dk;
    }
  }
  const steps = Math.max(1, Math.round(perSegment));
  const out: Point[] = [[0, ys[0]!]];
  for (let k = 0; k < n - 1; k++) {
    const y0 = ys[k]!;
    const y1 = ys[k + 1]!;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const y =
        (2 * t3 - 3 * t2 + 1) * y0 +
        (t3 - 2 * t2 + t) * m[k]! +
        (-2 * t3 + 3 * t2) * y1 +
        (t3 - t2) * m[k + 1]!;
      out.push([k + t, i === steps ? y1 : y]);
    }
  }
  return out;
}

/** The part of a polyline with x ≤ xMax, ending exactly at xMax (the growing line of a replay). */
export function partialLine(points: readonly Point[], xMax: number): Point[] {
  if (!points.length) return [];
  const out: Point[] = [];
  for (const p of points) {
    if (p[0] <= xMax) out.push(p);
    else break;
  }
  const last = out[out.length - 1];
  if (last && last[0] < xMax && out.length < points.length) {
    out.push([xMax, yAt(points, xMax)]);
  }
  return out;
}

/** The part of a polyline with x ≥ xMin, starting exactly at xMin (the future of a replay). */
export function tailLine(points: readonly Point[], xMin: number): Point[] {
  if (!points.length) return [];
  const out: Point[] = [];
  const first = points[0]!;
  if (xMin > first[0] && xMin < points[points.length - 1]![0]) out.push([xMin, yAt(points, xMin)]);
  for (const p of points) if (p[0] > xMin || (p[0] === xMin && !out.length)) out.push(p);
  return out;
}

/** y of a polyline at x (see polylineAt). */
export function yAt(points: readonly Point[], x: number): number {
  return polylineAt(
    points.map((p) => p[0]),
    points.map((p) => p[1]),
    x,
  );
}

/** First x where the polyline crosses from ≤ 0 to > 0 (linear between samples), or null. */
export function zeroCrossing(points: readonly Point[]): number | null {
  for (let i = 1; i < points.length; i++) {
    const [xa, ya] = points[i - 1]!;
    const [xb, yb] = points[i]!;
    if (ya <= 0 && yb > 0) return xa + ((0 - ya) / (yb - ya)) * (xb - xa);
  }
  return null;
}

/** Lowest point of a polyline (first one on ties). */
export function minPoint(points: readonly Point[]): Point | null {
  let best: Point | null = null;
  for (const p of points) if (!best || p[1] < best[1]) best = p;
  return best;
}

/** Axis box of a text label. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function boxesOverlap(a: Box, b: Box, pad = 2): boolean {
  return (
    a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad
  );
}

/** Approximate width of a mono label (JetBrains Mono advance ≈ 0.6 em). */
export function monoWidth(text: string, fontSize = 11): number {
  return [...text].length * fontSize * 0.6;
}

export interface PlacedLabel {
  /** Text anchor x (start or end, see `anchor`). */
  x: number;
  /** Baseline of the first line. */
  y: number;
  anchor: 'start' | 'end';
  box: Box;
}

/** Input of `placeLabel`. */
export interface LabelRequest {
  /** Anchor point (a marker). */
  ax: number;
  ay: number;
  /** Size of the label box (all lines). */
  w: number;
  h: number;
  area: PlotArea;
  /** Boxes to keep clear of (other labels, the scrubber pill). */
  avoid?: readonly Box[];
  /** A drawn line (pixel points, densely sampled) the label should not cover. */
  avoidLine?: readonly Point[];
  /** Vertical side to try first. */
  prefer?: 'below' | 'above';
  /** Distance between anchor and label. */
  gap?: number;
  /** Font size of the first line (for its baseline). */
  fontSize?: number;
}

/**
 * Places a (multi-line) label next to an anchor point: tries right and left of the anchor, each
 * with the preferred vertical side first, keeps it inside `area` and away from the `avoid` boxes.
 * Falls back to the first candidate that fits the area, or clamps it into the area.
 */
export function placeLabel(r: LabelRequest): PlacedLabel {
  const { ax, ay, w, h, area, avoid = [], avoidLine = [], prefer = 'below' } = r;
  const { gap = 10, fontSize = 11 } = r;
  const baseline = fontSize * 0.8;
  const vert = prefer === 'below' ? (['below', 'above'] as const) : (['above', 'below'] as const);
  const make = (side: 'right' | 'left', v: 'below' | 'above'): PlacedLabel => {
    const bx = side === 'right' ? ax + gap : ax - gap - w;
    const by = v === 'below' ? ay + gap * 0.6 : ay - gap * 0.6 - h;
    return {
      x: side === 'right' ? bx : bx + w,
      y: by + baseline,
      anchor: side === 'right' ? 'start' : 'end',
      box: { x: bx, y: by, w, h },
    };
  };
  const inside = (b: Box) =>
    b.x >= area.x0 - 0.5 && b.x + b.w <= area.x1 + 0.5 && b.y >= area.y0 && b.y + b.h <= area.y1;
  // best: clear of boxes and line; then: clear of boxes; then: inside the area
  let clearOfBoxes: PlacedLabel | null = null;
  let fallback: PlacedLabel | null = null;
  for (const side of ['right', 'left'] as const) {
    for (const v of vert) {
      const p = make(side, v);
      if (!inside(p.box)) continue;
      fallback ??= p;
      if (avoid.some((o) => boxesOverlap(p.box, o))) continue;
      if (!lineHitsBox(avoidLine, p.box)) return p;
      clearOfBoxes ??= p;
    }
  }
  if (clearOfBoxes) return clearOfBoxes;
  if (fallback) return fallback;
  const p = make('right', vert[0]);
  const bx = clamp(p.box.x, area.x0, Math.max(area.x0, area.x1 - w));
  const by = clamp(p.box.y, area.y0, Math.max(area.y0, area.y1 - h));
  return { x: bx, y: by + baseline, anchor: 'start', box: { x: bx, y: by, w, h } };
}

/** True when a densely sampled polyline passes through a box (points and segment midpoints). */
export function lineHitsBox(points: readonly Point[], b: Box, pad = 2): boolean {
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

/** Axis label in USD millions with as many decimals as the step needs: +0.5, −1.0, 0. */
export function axisMio(v: number, step: number, lang: Lang = 'de'): string {
  // as many decimals as the step has: 0.5 → 1, 0.25 → 2, 1 → 0 (+1.0 style for half steps)
  const stepMio = Math.abs(step) / 1e6;
  let digits = 0;
  while (digits < 3 && Math.abs(stepMio * 10 ** digits - Math.round(stepMio * 10 ** digits)) > 1e-9)
    digits++;
  const fixed = Math.abs(v / 1e6) < 1e-9 ? 0 : v / 1e6;
  return fmtNumber(fixed, lang, { digits: fixed === 0 ? 0 : digits, sign: true });
}

/**
 * Money with the sign in front of the currency, as in the running text: «−USD 796’324»,
 * «+USD 59’197» (with `sign`), «USD 0». Built on fmtMoney.
 */
export function fmtSignedMoney(v: number, sign = false, ccy = 'USD', lang: Lang = 'de'): string {
  const body = fmtMoney(Math.abs(v), ccy, 0, false, lang);
  if (Math.round(Math.abs(v)) === 0) return body;
  if (v < 0) return `${MINUS}${body}`;
  return sign ? `+${body}` : body;
}

/** Percent with as many decimals as needed: 25 % but 33.3 % (fmtPct underneath). */
export function fmtPctAuto(fraction: number, lang: Lang = 'de'): string {
  const v = fraction * 100;
  return fmtPct(fraction, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1, false, lang);
}

/** Cumulative series with a leading 0 for t = 0, padded flat to `length` (+1) entries. */
export function cumulativeSeries(values: readonly number[], length = values.length): number[] {
  const out = [0, ...values];
  const last = out[out.length - 1]!;
  while (out.length < length + 1) out.push(last);
  return out.slice(0, length + 1);
}

/** Yearly series padded with zeros to `length` entries (year 1..length). */
export function yearlySeries(values: readonly number[], length = values.length): number[] {
  const out = values.slice(0, length);
  while (out.length < length) out.push(0);
  return out;
}
