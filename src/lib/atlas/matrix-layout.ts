/**
 * Geometry of the positioning matrix (§9 Matrix), pure and shared by the island and the unit
 * tests: the plot area between the axis bands, bubbles (size = Total AuM, area-true; kind =
 * listed, partner-owned or without a comparable number), dots pushed apart where they would sit
 * on top of each other, the quadrant labels in the four corners and the house labels around
 * their bubbles. Everything is computed from the data, so more houses need no code change.
 */
import type { AxisId, Gp } from '@/data/gp/types';
import { aumBars } from './aum';
import { type Box, leaderLine, monoWidth, placeLabels, type LabelPlacement } from './labels';
import {
  bubbleRadius,
  dodge,
  keyboardOrder,
  matrixPoints,
  quadrantCounts,
  visualOrder,
  type MatrixPoint,
} from './matrix';

export type Quad = 'll' | 'lh' | 'hl' | 'hh';
export const QUADS: readonly Quad[] = ['lh', 'hh', 'll', 'hl'];
export type BubbleKind = 'listed' | 'private' | 'missing';

/** Plot widths below this use small bubbles and abbreviations. */
export const NARROW = 620;
/** Centres closer than this (both directions) are pushed apart (WCAG 2.5.8 spacing). */
export const MIN_GAP = 24;

export interface Geometry {
  width: number;
  height: number;
  narrow: boolean;
  /** Band left of the plot with the y caption. */
  yBand: number;
  /** Band under the plot with the x caption. */
  xBand: number;
  /** Plot area (between the bands). */
  area: Box;
  /** Inner padding of the area so the largest bubble stays inside. */
  pad: number;
  radius: { min: number; max: number };
  label: { font: number; h: number };
  quadFont: number;
}

export function matrixGeometry(width: number, height: number): Geometry {
  const narrow = width < NARROW;
  const yBand = narrow ? 22 : 26;
  const xBand = narrow ? 30 : 32;
  const radius = narrow ? { min: 5, max: 15 } : { min: 7, max: 24 };
  return {
    width,
    height,
    narrow,
    yBand,
    xBand,
    area: { x0: yBand, y0: 0, x1: width, y1: height - xBand },
    pad: radius.max + (narrow ? 8 : 10),
    radius,
    label: narrow ? { font: 11, h: 22 } : { font: 11.5, h: 22 },
    quadFont: narrow ? 10 : 10.5,
  };
}

/** Pixel position of a 0–100 point inside the padded plot area. */
export function plotPixel(p: MatrixPoint, g: Geometry): { px: number; py: number } {
  const { area, pad } = g;
  const iw = Math.max(1, area.x1 - area.x0 - 2 * pad);
  const ih = Math.max(1, area.y1 - area.y0 - 2 * pad);
  return {
    px: area.x0 + pad + (p.x / 100) * iw,
    py: area.y0 + pad + (1 - p.y / 100) * ih,
  };
}

export function bubbleKind(g: Pick<Gp, 'listing' | 'aum'>): BubbleKind {
  if (g.aum.usdBn === null || !Number.isFinite(g.aum.usdBn)) return 'missing';
  return g.listing ? 'listed' : 'private';
}

export interface LayoutDot extends MatrixPoint {
  px: number;
  py: number;
  r: number;
  kind: BubbleKind;
  quad: Quad;
}

export interface LayoutLabel extends LabelPlacement {
  text: string;
  leader: { x1: number; y1: number; x2: number; y2: number } | null;
}

export interface QuadLabel {
  quad: Quad;
  /** First line: pole of the x axis; second line: pole of the y axis. */
  lines: [string, string];
  count: number;
  box: Box;
}

export interface MatrixLayout {
  geo: Geometry;
  /** In the order they are drawn (after pushing apart): left to right, then top to bottom. */
  dots: LayoutDot[];
  labels: Map<string, LayoutLabel>;
  quads: QuadLabel[];
  maxUsdBn: number;
}

export interface LayoutOptions {
  /** Label text per house (name, or abbreviation on narrow plots). */
  text?: (g: Gp, narrow: boolean) => string;
  /** Placed first (the selected house). */
  priorityId?: string | null;
}

const quadLetter = (q: Quad, i: 0 | 1) => q[i] === 'h';

/** Width of an uppercase mono caption with 0.08 em letter spacing. */
export function capsWidth(text: string, font: number): number {
  return Math.ceil(text.length * font * 0.68);
}

export function layoutMatrix(
  gps: readonly Gp[],
  axes: { x: AxisId; y: AxisId },
  poles: { x: { lo: string; hi: string }; y: { lo: string; hi: string } },
  width: number,
  height: number,
  opts: LayoutOptions = {},
): MatrixLayout {
  const geo = matrixGeometry(width, height);
  const { area, narrow } = geo;
  const { max: maxUsdBn } = aumBars(gps);
  const byId = new Map(gps.map((g) => [g.id, g]));
  const points = keyboardOrder(matrixPoints(gps, axes.x, axes.y));
  const counts = quadrantCounts(points);

  // Quadrant labels, 10 px inside the outer corners of the plot area.
  const lineH = 16;
  const quads: QuadLabel[] = QUADS.map((quad) => {
    const lines: [string, string] = [
      quadLetter(quad, 0) ? poles.x.hi : poles.x.lo,
      quadLetter(quad, 1) ? poles.y.hi : poles.y.lo,
    ];
    const pill = monoWidth(String(counts[quad].length), geo.quadFont, 6) + 6;
    const w = Math.max(capsWidth(lines[0], geo.quadFont) + pill, capsWidth(lines[1], geo.quadFont));
    const h = 2 * lineH + 2;
    const right = quadLetter(quad, 0);
    const top = quadLetter(quad, 1);
    const x0 = right ? area.x1 - 10 - w : area.x0 + 10;
    const y0 = top ? area.y0 + 10 : area.y1 - 10 - h;
    return { quad, lines, count: counts[quad].length, box: { x0, y0, x1: x0 + w, y1: y0 + h } };
  });

  const inner = { x0: area.x0 + 12, y0: area.y0 + 12, x1: area.x1 - 12, y1: area.y1 - 12 };
  const pushed = new Map(
    dodge(
      points.map((p) => ({ id: p.id, ...plotPixel(p, geo) })),
      MIN_GAP,
      inner,
    ).map((d) => [d.id, d]),
  );
  // Tab order follows the picture: pushed-apart dots can swap their left-to-right order.
  const byPoint = new Map(points.map((p) => [p.id, p]));
  const drawn = visualOrder([...pushed.values()]).map((d) => byPoint.get(d.id)!);
  const dots: LayoutDot[] = drawn.map((p) => {
    const g = byId.get(p.id)!;
    const { px, py } = pushed.get(p.id)!;
    const quad = `${p.x >= 50 ? 'h' : 'l'}${p.y >= 50 ? 'h' : 'l'}` as Quad;
    return {
      ...p,
      px,
      py,
      r: bubbleRadius(g.aum.usdBn, maxUsdBn, geo.radius),
      kind: bubbleKind(g),
      quad,
    };
  });

  const text = opts.text ?? ((g: Gp, n: boolean) => (n ? g.abbr : g.name));
  const placed = placeLabels(
    dots.map((d) => {
      const s = text(byId.get(d.id)!, narrow);
      return {
        id: d.id,
        x: d.px,
        y: d.py,
        r: d.r,
        w: monoWidth(s, geo.label.font, 7),
        h: geo.label.h,
        priority: d.id === opts.priorityId ? 2 : 0,
      };
    }),
    { width, height },
    {
      gap: 3,
      padding: 2,
      obstacles: [
        ...quads.map((q) => q.box),
        { x0: 0, y0: area.y1, x1: width, y1: height },
        { x0: 0, y0: 0, x1: area.x0, y1: height },
      ],
    },
  );
  const labels = new Map<string, LayoutLabel>();
  for (const l of placed) {
    const d = dots.find((x) => x.id === l.id)!;
    const leader = leaderLine({ x: d.px, y: d.py }, l, d.r, l.ambiguous ? 0 : 10);
    labels.set(l.id, { ...l, text: text(byId.get(l.id)!, narrow), leader });
  }
  return { geo, dots, labels, quads, maxUsdBn };
}

/** Centre lines of the plot area (value 50 on both axes). */
export function midLines(geo: Geometry): { x: number; y: number } {
  const p = plotPixel({ id: '', x: 50, y: 50 }, geo);
  return { x: p.px, y: p.py };
}
