/**
 * Label collision avoidance for the positioning matrix (§9 Matrix, design README «Labels
 * kollidieren nicht»). Greedy placement: every label tries a fixed list of candidate positions
 * around its dot (right, left, above, below, the diagonals, then the same sides shifted up and
 * down, then two rings further out, which the matrix connects with a leader line) and takes the
 * first one that touches neither an already placed label, nor another dot (with its own radius),
 * nor the plot border, and that lies closer to its own dot than to any other (else it reads as
 * the neighbour's name; such a place is only taken with a leader line). Five placement orders
 * are tried and the best result kept. If no place is free, it takes the candidate with the
 * least overlap, or is hidden when `allowHide` is set. Labels with a higher priority are placed
 * first. Pure: no DOM, all sizes in CSS pixels.
 */

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface LabelInput {
  id: string;
  /** Dot centre. */
  x: number;
  y: number;
  /** Label size. */
  w: number;
  h: number;
  /** Placed first when higher (default 0). */
  priority?: number;
  /** Radius of this dot (bubble charts); falls back to `dotRadius` of the options. */
  r?: number;
}

export type Side =
  'right' | 'left' | 'top' | 'bottom' | 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface LabelPlacement {
  id: string;
  side: Side;
  /** Top-left corner of the label box. */
  x: number;
  y: number;
  w: number;
  h: number;
  hidden: boolean;
  /** Overlap area in px² of the chosen position (0 = free). */
  overlap: number;
  /**
   * True when another dot lies closer to the label than its own dot: the label must then be
   * tied to its dot with a leader line, or it reads as the neighbour's name.
   */
  ambiguous: boolean;
}

export interface PlaceOptions {
  /** Distance between dot edge and label (default 6). */
  gap?: number;
  /** Dot radius used for the dot obstacles (default 7). */
  dotRadius?: number;
  /** Hide labels that cannot be placed without overlap (default false). */
  allowHide?: boolean;
  /** Minimum free space between two labels (default 2). */
  padding?: number;
  /** Further boxes labels must avoid (axis captions, legends). */
  obstacles?: readonly Box[];
}

export function overlapArea(a: Box, b: Box): number {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? w * h : 0;
}

export function boxesOverlap(a: Box, b: Box): boolean {
  return overlapArea(a, b) > 0;
}

/** Area of `b` that lies outside the bounds [0, width] × [0, height]. */
export function outsideArea(b: Box, width: number, height: number): number {
  const area = (b.x1 - b.x0) * (b.y1 - b.y0);
  return area - overlapArea(b, { x0: 0, y0: 0, x1: width, y1: height });
}

/** Candidate boxes around a dot, in order of preference. */
export function candidates(
  it: LabelInput,
  gap: number,
  r: number,
): Array<{ side: Side; box: Box }> {
  const { x, y, w, h } = it;
  const d = r + gap;
  const mk = (side: Side, x0: number, y0: number) => ({
    side,
    box: { x0, y0, x1: x0 + w, y1: y0 + h },
  });
  const base = [
    mk('right', x + d, y - h / 2),
    mk('left', x - d - w, y - h / 2),
    mk('top', x - w / 2, y - d - h),
    mk('bottom', x - w / 2, y + d),
    mk('top-right', x + r * 0.7, y - r * 0.7 - h),
    mk('bottom-right', x + r * 0.7, y + r * 0.7),
    mk('top-left', x - r * 0.7 - w, y - r * 0.7 - h),
    mk('bottom-left', x - r * 0.7 - w, y + r * 0.7),
  ];
  // Same sides, shifted vertically: keeps the label next to its dot in dense clusters.
  const shifted: Array<{ side: Side; box: Box }> = [];
  for (const k of [1, 2, 3]) {
    for (const sign of [-1, 1]) {
      const dy = sign * k * (h * 0.75);
      shifted.push(mk('right', x + d, y - h / 2 + dy));
      shifted.push(mk('left', x - d - w, y - h / 2 + dy));
    }
  }
  // Further out (drawn with a leader line): two rings around the dot for dense clusters.
  const far: Array<{ side: Side; box: Box }> = [];
  for (const m of [2, 3.2, 4.5, 6]) {
    const f = d * m;
    far.push(mk('right', x + f, y - h / 2));
    far.push(mk('left', x - f - w, y - h / 2));
    far.push(mk('top', x - w / 2, y - f - h));
    far.push(mk('bottom', x - w / 2, y + f));
    far.push(mk('top-right', x + f * 0.7, y - f * 0.7 - h));
    far.push(mk('bottom-right', x + f * 0.7, y + f * 0.7));
    far.push(mk('top-left', x - f * 0.7 - w, y - f * 0.7 - h));
    far.push(mk('bottom-left', x - f * 0.7 - w, y + f * 0.7));
  }
  return [...base, ...shifted, ...far];
}

export function placeLabels(
  items: readonly LabelInput[],
  bounds: { width: number; height: number },
  opts: PlaceOptions = {},
): LabelPlacement[] {
  const gap = opts.gap ?? 6;
  const rDefault = opts.dotRadius ?? 7;
  const pad = opts.padding ?? 2;
  const rOf = (it: LabelInput) => it.r ?? rDefault;
  const dots: Array<{ id: string; x: number; y: number; box: Box }> = items.map((it) => {
    const r = rOf(it);
    const box = { x0: it.x - r, y0: it.y - r, x1: it.x + r, y1: it.y + r };
    return { id: it.id, x: it.x, y: it.y, box };
  });
  // Greedy placement depends on the order: try input order, longest label first and top to
  // bottom, keep the result with the least overlap, then the fewest ambiguous labels.
  const indexed = items.map((it, i) => ({ it, i }));
  const prio = (a: { it: LabelInput }, b: { it: LabelInput }) =>
    (b.it.priority ?? 0) - (a.it.priority ?? 0);
  const orders = [
    [...indexed].sort((a, b) => prio(a, b) || a.i - b.i),
    [...indexed].sort((a, b) => prio(a, b) || b.it.w - a.it.w || a.i - b.i),
    [...indexed].sort((a, b) => prio(a, b) || a.it.y - b.it.y || a.i - b.i),
    [...indexed].sort((a, b) => prio(a, b) || b.it.x - a.it.x || a.i - b.i),
    [...indexed].sort((a, b) => prio(a, b) || b.it.y - a.it.y || a.i - b.i),
  ];
  let bestRun: { result: Map<string, LabelPlacement>; overlap: number; ambiguous: number } | null =
    null;
  for (const order of orders) {
    const run = placeOnce(order.map((o) => o.it));
    const overlap = [...run.values()].reduce((s, p) => s + p.overlap, 0);
    const ambiguous = [...run.values()].filter((p) => p.ambiguous).length;
    if (
      !bestRun ||
      overlap < bestRun.overlap ||
      (overlap === bestRun.overlap && ambiguous < bestRun.ambiguous)
    )
      bestRun = { result: run, overlap, ambiguous };
    if (overlap === 0 && ambiguous === 0) break;
  }
  return items.map((it) => bestRun!.result.get(it.id)!);

  function placeOnce(order: readonly LabelInput[]): Map<string, LabelPlacement> {
    const placed: Box[] = [...(opts.obstacles ?? [])];
    const result = new Map<string, LabelPlacement>();
    for (const it of order) place(it, placed, result);
    return result;
  }

  function place(it: LabelInput, placed: Box[], result: Map<string, LabelPlacement>): void {
    const r = rOf(it);
    let best: { side: Side; box: Box; score: number; overlap: number; ambiguous: boolean } | null =
      null;
    for (const c of candidates(it, gap, r)) {
      const grown = {
        x0: c.box.x0 - pad,
        y0: c.box.y0 - pad,
        x1: c.box.x1 + pad,
        y1: c.box.y1 + pad,
      };
      let overlap = outsideArea(c.box, bounds.width, bounds.height) * 4;
      for (const p of placed) overlap += overlapArea(grown, p);
      for (const d of dots) if (d.id !== it.id) overlap += overlapArea(c.box, d.box) * 2;
      // Ownership: a label nearer to another dot than to its own reads as the wrong name.
      const own = pointBoxDistance(it.x, it.y, c.box) - r;
      const ambiguous = dots.some(
        (d) => d.id !== it.id && pointBoxDistance(d.x, d.y, c.box) - (d.box.x1 - d.x) < own,
      );
      const area = (c.box.x1 - c.box.x0) * (c.box.y1 - c.box.y0);
      // Overlaps always weigh more than an ambiguous (but free) place; far rings cost a little.
      const score = overlap * 100 + (ambiguous ? area * 4 : 0);
      if (!best || score < best.score) best = { ...c, score, overlap, ambiguous };
      if (score === 0) break;
    }
    const b = best!;
    const hidden = b.overlap > 0 && !!opts.allowHide;
    if (!hidden) placed.push(b.box);
    result.set(it.id, {
      id: it.id,
      side: b.side,
      x: b.box.x0,
      y: b.box.y0,
      w: it.w,
      h: it.h,
      hidden,
      overlap: b.overlap,
      ambiguous: b.ambiguous,
    });
  }
}

/** Distance from a point to a box (0 inside). */
export function pointBoxDistance(x: number, y: number, b: Box): number {
  const dx = Math.max(b.x0 - x, 0, x - b.x1);
  const dy = Math.max(b.y0 - y, 0, y - b.y1);
  return Math.hypot(dx, dy);
}

/**
 * Leader line from the dot edge to the nearest point of its label, or null when the label sits
 * right next to the dot (closer than `minGap` px from the dot edge).
 */
export function leaderLine(
  dot: { x: number; y: number },
  label: Pick<LabelPlacement, 'x' | 'y' | 'w' | 'h'>,
  r = 7,
  minGap = 9,
): { x1: number; y1: number; x2: number; y2: number } | null {
  const cx = Math.min(Math.max(dot.x, label.x), label.x + label.w);
  const cy = Math.min(Math.max(dot.y, label.y), label.y + label.h);
  const dx = cx - dot.x;
  const dy = cy - dot.y;
  const dist = Math.hypot(dx, dy);
  if (dist - r < minGap) return null;
  return { x1: dot.x + (dx / dist) * r, y1: dot.y + (dy / dist) * r, x2: cx, y2: cy };
}

/** Width of a mono label: JetBrains Mono advances 0.6 em per character. */
export function monoWidth(text: string, fontSize: number, paddingX = 0): number {
  return Math.ceil(text.length * fontSize * 0.6 + 2 * paddingX);
}
