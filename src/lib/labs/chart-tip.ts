/**
 * Pure helpers of the chart kit shared by the labs (src/components/lab/ChartTip.tsx): where a
 * tooltip goes so it never covers the mark it describes, the keyboard cursor, the text a screen
 * reader hears, and the layout of callouts that point into a chart.
 *
 * No numbers are made here: every value in a tip or a callout is a string the lab formatted from
 * a core result (src/lib/pm via src/lib/labs/<id>.ts).
 */
import { MINUS, TIMES } from '@/lib/format';
import { splitLabel, textWidth } from './rendite-kit';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type TipTone = 'lp' | 'gp' | 'good' | 'warn' | 'muted' | 'blue' | 'teal' | 'violet';

export interface TipRow {
  label: string;
  value: string;
  tone?: TipTone;
}

/** Content of one tooltip: a title, label/value rows and the formula with the actual values. */
export interface TipData {
  title: string;
  rows: TipRow[];
  /** e.g. «9.4 × 10.0× = +93.9» (built with `derive`). */
  derivation?: string;
}

/** Below this frame width the tip docks as a full-width strip above or below the mark. */
export const TIP_DOCK_WIDTH = 480;

function intersection(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Top-left corner of a tip of size `tip` for the mark `anchor`, inside a frame of size `frame`
 * (all in CSS px, frame coordinates). Wide frames try right, left, above and below the mark at
 * `gap` px, kept inside the frame; the first place that does not touch the mark wins, else the
 * one that covers least. Narrow frames (< TIP_DOCK_WIDTH) dock the tip full width just under the
 * chart (over the KPI tiles, never over the chart and the finger); `docked` says so.
 */
export function placeTip(
  anchor: Box,
  tip: { w: number; h: number },
  frame: { w: number; h: number },
  gap = 12,
): { x: number; y: number; docked: boolean } {
  if (frame.w < TIP_DOCK_WIDTH) return { x: 0, y: frame.h + gap / 2, docked: true };
  const maxX = Math.max(0, frame.w - tip.w);
  const maxY = Math.max(0, frame.h - tip.h);
  const cy = anchor.y + anchor.h / 2 - tip.h / 2;
  const cx = anchor.x + anchor.w / 2 - tip.w / 2;
  const candidates: Array<[number, number]> = [
    [anchor.x + anchor.w + gap, cy],
    [anchor.x - gap - tip.w, cy],
    [cx, anchor.y - gap - tip.h],
    [cx, anchor.y + anchor.h + gap],
  ];
  // a little air round the mark: a tip that only touches it still reads as covering it
  const keep: Box = { x: anchor.x - 4, y: anchor.y - 4, w: anchor.w + 8, h: anchor.h + 8 };
  let best = { x: 0, y: 0, cover: Infinity };
  for (const [x0, y0] of candidates) {
    const x = clamp(x0, 0, maxX);
    const y = clamp(y0, 0, maxY);
    const cover = intersection({ x, y, w: tip.w, h: tip.h }, keep);
    if (cover === 0) return { x, y, docked: false };
    if (cover < best.cover) best = { x, y, cover };
  }
  return { x: best.x, y: best.y, docked: false };
}

/** Next cursor index for a key, or undefined if the key does not move the cursor. */
export function stepCursor(index: number | null, key: string, count: number): number | undefined {
  if (count <= 0) return undefined;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (key === 'ArrowRight' || key === 'ArrowDown') {
    return index === null ? 0 : Math.min(count - 1, index + 1);
  }
  if (key === 'ArrowLeft' || key === 'ArrowUp') {
    return index === null ? count - 1 : Math.max(0, index - 1);
  }
  return undefined;
}

/** The sentence the live region speaks for a tip: «Titel: Zeile 1, Zeile 2. Herleitung». */
export function tipSpeech(tip: TipData): string {
  const rows = tip.rows.map((r) => `${r.label} ${r.value}`).join(', ');
  const head = rows ? `${tip.title}: ${rows}.` : `${tip.title}.`;
  return tip.derivation ? `${head} ${tip.derivation}` : head;
}

export type DeriveOp = '+' | '-' | 'x' | '/' | '=';
const OPS: Record<DeriveOp, string> = { '+': '+', '-': MINUS, x: TIMES, '/': '÷', '=': '=' };

/**
 * A derivation line from formatted values and operators, with typographic signs:
 * derive('9.4', 'x', '10.0×', '=', '+93.9') → «9.4 × 10.0× = +93.9».
 */
export function derive(...parts: Array<string | DeriveOp>): string {
  return parts.map((p) => (p in OPS ? OPS[p as DeriveOp] : p)).join(' ');
}

/* ---------- Callouts ---------- */

/** Direction of the label box seen from the target point. */
export type CalloutDir = 'n' | 's' | 'e' | 'w';

export interface CalloutLayout {
  /** Target point (dot). */
  tx: number;
  ty: number;
  /** Label box. */
  box: Box;
  /** Leader line from the target to the box edge. */
  line: [number, number, number, number];
  lines: string[];
}

export const CALLOUT_FONT = 12.5;
const CALLOUT_PAD_X = 9;
const CALLOUT_LINE_H = 16;
const CALLOUT_MAX_W = 200;

/**
 * Geometry of a callout: a label box `len` px from the target in direction `dir`, wrapped to at
 * most two lines of `CALLOUT_MAX_W` px and kept inside [x0, x1] × [y0, y1].
 */
export function calloutLayout(
  tx: number,
  ty: number,
  text: string,
  dir: CalloutDir,
  len: number,
  bounds: { x0: number; x1: number; y0: number; y1: number },
  /** Horizontal shift of a box above or below the target (the leader stays vertical). */
  shift = 0,
  maxW = CALLOUT_MAX_W,
): CalloutLayout {
  const maxText = Math.min(maxW, bounds.x1 - bounds.x0) - 2 * CALLOUT_PAD_X;
  const lines = splitLabel(text, maxText, CALLOUT_FONT, false);
  const textW = Math.max(...lines.map((l) => textWidth(l, CALLOUT_FONT, false)));
  const w = Math.ceil(Math.min(textW, maxText) + 2 * CALLOUT_PAD_X);
  const h = lines.length * CALLOUT_LINE_H + 10;
  let bx: number;
  let by: number;
  if (dir === 'n' || dir === 's') {
    bx = tx - w / 2 + shift;
    by = dir === 'n' ? ty - len - h : ty + len;
  } else {
    bx = dir === 'e' ? tx + len : tx - len - w;
    by = ty - h / 2;
  }
  bx = clamp(bx, bounds.x0, Math.max(bounds.x0, bounds.x1 - w));
  by = clamp(by, bounds.y0, Math.max(bounds.y0, bounds.y1 - h));
  // the leader ends at the box edge that faces the target
  const ex = clamp(tx, bx, bx + w);
  const ey = dir === 'n' ? by + h : dir === 's' ? by : clamp(ty, by, by + h);
  const lx = dir === 'e' ? bx : dir === 'w' ? bx + w : ex;
  return { tx, ty, box: { x: bx, y: by, w, h }, line: [tx, ty, lx, ey], lines };
}

/** True if two boxes overlap (touching edges do not count). */
export function boxesOverlap(a: Box, b: Box): boolean {
  return intersection(a, b) > 0;
}

/**
 * The first callout placement out of `tries` ([direction, leader length]) whose label box stays
 * clear of every obstacle (bars, value labels, other callouts); null if none fits, then the lab
 * shows no callout and the sentence in «Was du siehst» carries the point alone.
 */
export function pickCallout(
  tx: number,
  ty: number,
  text: string,
  tries: ReadonlyArray<readonly [CalloutDir, number]>,
  bounds: { x0: number; x1: number; y0: number; y1: number },
  obstacles: readonly Box[],
  maxW = CALLOUT_MAX_W,
): CalloutLayout | null {
  const free = (c: CalloutLayout) => {
    const pad: Box = { x: c.box.x - 3, y: c.box.y - 3, w: c.box.w + 6, h: c.box.h + 6 };
    return !obstacles.some((o) => boxesOverlap(pad, o));
  };
  for (const [dir, len] of tries) {
    const c = calloutLayout(tx, ty, text, dir, len, bounds, 0, maxW);
    if (free(c)) return c;
    if (dir === 'e' || dir === 'w') continue;
    // above or below: slide the box sideways while the target stays over it
    const reach = c.box.w / 2 - 10;
    for (let d = 6; d <= reach; d += 6) {
      for (const sh of [d, -d]) {
        const s = calloutLayout(tx, ty, text, dir, len, bounds, sh, maxW);
        if (s.box.x + 8 <= tx && tx <= s.box.x + s.box.w - 8 && free(s)) return s;
      }
    }
  }
  return null;
}

/**
 * A sum with typographic signs: deriveSum([93.9, −58.8, 40], f, '+75.1') → «93.9 − 58.8 + 40.0 =
 * +75.1» (`fmt` formats absolute values).
 */
export function deriveSum(
  values: readonly number[],
  fmt: (v: number) => string,
  total: string,
): string {
  const parts: string[] = [];
  values.forEach((v, i) => {
    if (i === 0) parts.push(v < 0 ? `${MINUS}${fmt(-v)}` : fmt(v));
    else parts.push(v < 0 ? MINUS : '+', fmt(Math.abs(v)));
  });
  return [...parts, '=', total].join(' ');
}
