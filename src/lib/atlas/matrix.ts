/**
 * Positioning matrix (§9 Matrix): points for two axes, pixel scale, keyboard order and axis
 * switching. Positions (0–100) are own estimates (meta.positionsNote); the UI says so.
 */
import type { AxisId, Gp } from '@/data/gp/types';

export interface MatrixPoint {
  id: string;
  /** Position on the x axis, 0–100. */
  x: number;
  /** Position on the y axis, 0–100. */
  y: number;
}

export function matrixPoints(gps: readonly Gp[], xAxis: AxisId, yAxis: AxisId): MatrixPoint[] {
  return gps.map((g) => ({ id: g.id, x: g.pos[xAxis], y: g.pos[yAxis] }));
}

/** Tab order: left to right, and top to bottom for equal x (higher y first). */
export function keyboardOrder<T extends MatrixPoint>(points: readonly T[]): T[] {
  return [...points].sort((a, b) => a.x - b.x || b.y - a.y || a.id.localeCompare(b.id));
}

export interface PlotFrame {
  width: number;
  height: number;
  /** Inner padding so dots and labels stay inside. */
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Pixel position of a point (y grows downwards on screen). */
export function toPixel(p: MatrixPoint, f: PlotFrame): { px: number; py: number } {
  const iw = Math.max(1, f.width - f.left - f.right);
  const ih = Math.max(1, f.height - f.top - f.bottom);
  return { px: f.left + (p.x / 100) * iw, py: f.top + (1 - p.y / 100) * ih };
}

/** Same as toPixel, as percentages of the frame (for CSS left/top, independent of width). */
export function toPercent(p: MatrixPoint, f: PlotFrame): { left: number; top: number } {
  const { px, py } = toPixel(p, f);
  return { left: (px / f.width) * 100, top: (py / f.height) * 100 };
}

/**
 * Picks an axis for x or y. Choosing the axis the other dimension already shows swaps them,
 * so the matrix never plots one axis against itself.
 */
export function pickAxis(
  current: { x: AxisId; y: AxisId },
  which: 'x' | 'y',
  axis: AxisId,
): { x: AxisId; y: AxisId } {
  if (which === 'x') {
    if (axis === current.y) return { x: axis, y: current.x };
    return { x: axis, y: current.y };
  }
  if (axis === current.x) return { x: current.y, y: axis };
  return { x: current.x, y: axis };
}

/** Quadrant of a point: 'hl' = high x, low y, etc. (50 is the centre line). */
export function quadrant(p: MatrixPoint): 'll' | 'lh' | 'hl' | 'hh' {
  return `${p.x >= 50 ? 'h' : 'l'}${p.y >= 50 ? 'h' : 'l'}` as 'll' | 'lh' | 'hl' | 'hh';
}

/** Houses per quadrant, for the text summary under the chart. */
export function quadrantCounts(
  points: readonly MatrixPoint[],
): Record<'ll' | 'lh' | 'hl' | 'hh', string[]> {
  const out = { ll: [] as string[], lh: [] as string[], hl: [] as string[], hh: [] as string[] };
  for (const p of points) out[quadrant(p)].push(p.id);
  return out;
}

export interface PlacedDot {
  id: string;
  px: number;
  py: number;
}

/**
 * Tab order of dots as drawn (after `dodge`): left to right, then top to bottom. In dense
 * clusters the pushed-apart dots can swap their left-to-right order, so focus follows the
 * picture rather than the raw positions (WCAG 2.4.3).
 */
export function visualOrder<T extends PlacedDot>(dots: readonly T[]): T[] {
  return [...dots].sort((a, b) => a.px - b.px || a.py - b.py || a.id.localeCompare(b.id));
}

/**
 * Pushes dots apart until no two square tap targets of `minDist` px overlap (WCAG 2.5.8):
 * afterwards max(|dx|, |dy|) ≥ minDist for every pair. Each overlapping pair moves apart along
 * the axis where it is already further apart (the smaller move), symmetric and deterministic;
 * dots stay inside `bounds`. Only dense clusters move, and only as far as needed; labels and
 * tables keep showing the exact positions.
 */
export function dodge(
  dots: readonly PlacedDot[],
  minDist: number,
  bounds: { x0: number; y0: number; x1: number; y1: number },
  iterations = 120,
): PlacedDot[] {
  const out = dots.map((d) => ({ ...d }));
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const target = minDist + 0.01;
  for (let it = 0; it < iterations; it++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!;
        const b = out[j]!;
        const dx = b.px - a.px;
        const dy = b.py - a.py;
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= minDist) continue;
        moved = true;
        // Move along x when the pair is wider than tall (or blocked vertically by the bounds).
        const blockedY =
          (a.py <= bounds.y0 || a.py >= bounds.y1) && (b.py <= bounds.y0 || b.py >= bounds.y1);
        if (Math.abs(dx) >= Math.abs(dy) || blockedY) {
          const dir = dx === 0 ? 1 : Math.sign(dx);
          const push = (target - Math.abs(dx)) / 2;
          a.px = clamp(a.px - dir * push, bounds.x0, bounds.x1);
          b.px = clamp(b.px + dir * push, bounds.x0, bounds.x1);
        } else {
          const dir = Math.sign(dy);
          const push = (target - Math.abs(dy)) / 2;
          a.py = clamp(a.py - dir * push, bounds.y0, bounds.y1);
          b.py = clamp(b.py + dir * push, bounds.y0, bounds.y1);
        }
      }
    }
    if (!moved) break;
  }
  return out;
}

/**
 * Bubble radius for a Total AuM, area-true: the area grows with the AuM
 * (r = min + (max − min) · √(usdBn / maxUsdBn)). Houses without a comparable number get a fixed
 * small radius (`min + 3`) and are drawn dashed.
 */
export function bubbleRadius(
  usdBn: number | null,
  maxUsdBn: number,
  range: { min: number; max: number },
): number {
  if (usdBn === null || !Number.isFinite(usdBn) || !(maxUsdBn > 0)) return range.min + 3;
  const share = Math.min(1, Math.max(0, usdBn / maxUsdBn));
  return range.min + (range.max - range.min) * Math.sqrt(share);
}

export interface HitDot {
  id: string;
  px: number;
  py: number;
  r: number;
}

/**
 * Nearest-dot hit testing: the dot whose centre is closest to the pointer, if it lies within
 * max(`minReach`, r + 8) px. With a reach of 22 px every dot offers a 44 px wide target, and in
 * dense clusters the nearest centre wins instead of whichever element lies on top.
 */
export function nearestDot(
  dots: readonly HitDot[],
  x: number,
  y: number,
  minReach = 22,
): string | null {
  let best: string | null = null;
  let bestD = Infinity;
  for (const d of dots) {
    const dist = Math.hypot(d.px - x, d.py - y);
    if (dist <= Math.max(minReach, d.r + 8) && dist < bestD) {
      best = d.id;
      bestD = dist;
    }
  }
  return best;
}

export interface PeekPlace {
  side: 'right' | 'left' | 'above' | 'below';
  /** Left edge of the card in px. */
  left: number;
  /** Exactly one of `top` (px from the plot top) and `bottom` (px from the plot bottom). */
  top?: number;
  bottom?: number;
}

/**
 * Place of the hover card for a dot: beside it (right first, then left), growing upwards from
 * the dot's lower edge where there is room, else downwards. On narrow plots where it fits on
 * neither side it sits above or below the dot. The card never covers its dot and stays inside
 * the plot; anchoring by `bottom` lets a shorter card stay next to its dot.
 */
export function peekPlacement(
  dot: { x: number; y: number; r: number },
  card: { w: number; h: number },
  plot: { width: number; height: number },
  gap = 12,
): PeekPlace {
  const d = dot.r + gap;
  const H = plot.height;
  const vertical = (anchorY: number) =>
    anchorY - card.h >= 0 ? { bottom: H - anchorY } : { top: Math.max(0, anchorY - 2 * dot.r) };
  if (dot.x + d + card.w <= plot.width) {
    return { side: 'right', left: dot.x + d, ...vertical(Math.min(H, dot.y + dot.r)) };
  }
  if (dot.x - d - card.w >= 0) {
    return { side: 'left', left: dot.x - d - card.w, ...vertical(Math.min(H, dot.y + dot.r)) };
  }
  const left = Math.min(Math.max(4, dot.x - card.w / 2), Math.max(4, plot.width - card.w - 4));
  if (dot.y - d - card.h >= 0) return { side: 'above', left, bottom: H - (dot.y - d) };
  return { side: 'below', left, top: Math.min(dot.y + d, Math.max(0, H - card.h)) };
}
