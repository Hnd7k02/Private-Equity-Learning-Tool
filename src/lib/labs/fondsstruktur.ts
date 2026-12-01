/**
 * Struktur-Schema (docs/MASTER_PROMPT.md §8.10): the nodes of a fund structure, the seven money
 * flows in teaching order and the geometry of the diagram (HTML nodes over SVG arrows).
 *
 * Pure functions, no DOM. Coordinates are CSS pixels of the diagram box: a base layout per mode
 * («wide» from 520 px, «narrow» = vertical phone layout) is scaled to the measured width, so the
 * SVG viewBox and the absolutely positioned HTML nodes share one coordinate system.
 */
import type { FundParams, FundResult } from '@/lib/pm';

export type NodeId = 'lps' | 'gp' | 'fonds' | 'manco' | 'portfolio';
export type FlowId =
  'zusage' | 'abruf' | 'investition' | 'fee' | 'exit' | 'ausschuettung' | 'carry';
/** Colour semantics: calls / money out orange, distributions blue, carry GP orange, fee grey. */
export type FlowKind = 'commit' | 'call' | 'dist' | 'fee' | 'carry';
export type SchemaMode = 'wide' | 'narrow';

export interface FlowDef {
  id: FlowId;
  from: NodeId;
  to: NodeId;
  kind: FlowKind;
  /** Parallel lane between the same two nodes (… −1, 0, +1 …), perpendicular to the link. */
  lane: number;
}

/** Node order = reading and tab order in the diagram. */
export const NODE_IDS: readonly NodeId[] = ['lps', 'gp', 'fonds', 'manco', 'portfolio'];

/** The seven flows in the order a fund lives through them. */
export const FLOW_STEPS: readonly FlowDef[] = [
  { id: 'zusage', from: 'lps', to: 'fonds', kind: 'commit', lane: -1 },
  { id: 'abruf', from: 'lps', to: 'fonds', kind: 'call', lane: 0 },
  { id: 'investition', from: 'fonds', to: 'portfolio', kind: 'call', lane: -0.5 },
  { id: 'fee', from: 'fonds', to: 'manco', kind: 'fee', lane: 0 },
  { id: 'exit', from: 'portfolio', to: 'fonds', kind: 'dist', lane: 0.5 },
  { id: 'ausschuettung', from: 'fonds', to: 'lps', kind: 'dist', lane: 1 },
  { id: 'carry', from: 'fonds', to: 'gp', kind: 'carry', lane: 0 },
];

/** Structural link without money: GP and Management Company belong to the same manager. */
export const STATIC_LINKS: ReadonlyArray<{ from: NodeId; to: NodeId }> = [
  { from: 'gp', to: 'manco' },
];

export const STEP_COUNT = FLOW_STEPS.length;

export function flowIndex(id: FlowId): number {
  return FLOW_STEPS.findIndex((f) => f.id === id);
}

/** Clamps a step index to 0 … STEP_COUNT − 1. */
export function clampStep(i: number): number {
  if (!Number.isFinite(i)) return 0;
  return Math.min(STEP_COUNT - 1, Math.max(0, Math.round(i)));
}

export type FlowState = 'hidden' | 'past' | 'active';

/** State of every flow for the current step (or all active when «Alle zeigen» is on). */
export function flowStates(step: number, all: boolean): Record<FlowId, FlowState> {
  const s = clampStep(step);
  const out = {} as Record<FlowId, FlowState>;
  FLOW_STEPS.forEach((f, i) => {
    out[f.id] = all || i === s ? 'active' : i < s ? 'past' : 'hidden';
  });
  return out;
}

/** Nodes touched by the active flow(s). */
export function activeNodes(step: number, all: boolean): Set<NodeId> {
  const st = flowStates(step, all);
  const out = new Set<NodeId>();
  for (const f of FLOW_STEPS) {
    if (st[f.id] === 'active') {
      out.add(f.from);
      out.add(f.to);
    }
  }
  return out;
}

/** Amount of each flow in the example fund (USD, whole fund life, one LP commitment). */
export type FlowAmounts = Record<FlowId, number>;

/**
 * Totals per flow from the calculation core: commitment, paid-in capital, invested capital,
 * management fees, gross exit proceeds, distributions to the LP and carry.
 */
export function flowAmounts(
  result: FundResult,
  params: Pick<FundParams, 'commitment'>,
): FlowAmounts {
  const sum = (k: 'invest' | 'distGross') => result.rows.reduce((a, r) => a + r[k], 0);
  return {
    zusage: params.commitment,
    abruf: result.summary.paidIn,
    investition: sum('invest'),
    fee: result.summary.fees,
    exit: sum('distGross'),
    ausschuettung: result.summary.lpDistributions,
    carry: result.summary.carry,
  };
}

/** Stroke width of a flow: proportional to its amount (min 3 px), so the diagram reads like a Sankey. */
export function strokeWidth(amount: number, max: number, mode: SchemaMode): number {
  const top = mode === 'wide' ? 14 : 11;
  const min = 3;
  if (!(max > 0) || !(amount > 0)) return min;
  return min + (top - min) * Math.min(1, amount / max);
}

/* ---------- Geometry ---------- */

export interface Point {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BaseLayout {
  w: number;
  h: number;
  nodes: Record<NodeId, Rect>;
  /** Distance between parallel lanes in base units. */
  laneGap: number;
}

/**
 * Base layouts. Wide: LPs and GP on top, Fonds in the middle with the Management Company to its
 * right, Portfoliofirmen below. Narrow (phones): the same graph stacked vertically.
 */
const BASE: Record<SchemaMode, BaseLayout> = {
  wide: {
    w: 1000,
    h: 560,
    laneGap: 26,
    nodes: {
      lps: { x: 24, y: 24, w: 270, h: 100 },
      gp: { x: 706, y: 24, w: 270, h: 100 },
      fonds: { x: 345, y: 226, w: 310, h: 108 },
      manco: { x: 726, y: 230, w: 250, h: 100 },
      portfolio: { x: 220, y: 436, w: 560, h: 100 },
    },
  },
  narrow: {
    w: 400,
    h: 724,
    laneGap: 22,
    nodes: {
      lps: { x: 6, y: 6, w: 178, h: 92 },
      gp: { x: 216, y: 6, w: 178, h: 92 },
      fonds: { x: 36, y: 244, w: 214, h: 104 },
      manco: { x: 236, y: 432, w: 158, h: 96 },
      portfolio: { x: 6, y: 622, w: 388, h: 96 },
    },
  },
};

export interface SchemaLayout {
  mode: SchemaMode;
  w: number;
  h: number;
  /** Scale from base units to pixels. */
  k: number;
  nodes: Record<NodeId, Rect>;
  laneGap: number;
}

/** Mode for a measured width: the vertical layout below 520 px. */
export function schemaMode(width: number): SchemaMode {
  return width < 520 ? 'narrow' : 'wide';
}

/** The layout scaled to `width` px (the mode follows from the width unless given). */
export function schemaLayout(width: number, mode: SchemaMode = schemaMode(width)): SchemaLayout {
  const b = BASE[mode];
  const k = width > 0 ? width / b.w : 1;
  const nodes = {} as Record<NodeId, Rect>;
  for (const id of NODE_IDS) {
    const r = b.nodes[id];
    nodes[id] = { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k };
  }
  return { mode, w: b.w * k, h: b.h * k, k, nodes, laneGap: b.laneGap * k };
}

export function center(r: Rect): Point {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/**
 * Point where a ray from `p` (inside `r`) in direction `d` leaves the rectangle.
 * Returns `p` itself for a zero direction.
 */
export function rayExit(r: Rect, p: Point, d: Point): Point {
  let t = Number.POSITIVE_INFINITY;
  if (d.x > 0) t = Math.min(t, (r.x + r.w - p.x) / d.x);
  if (d.x < 0) t = Math.min(t, (r.x - p.x) / d.x);
  if (d.y > 0) t = Math.min(t, (r.y + r.h - p.y) / d.y);
  if (d.y < 0) t = Math.min(t, (r.y - p.y) / d.y);
  if (!Number.isFinite(t)) return { ...p };
  return { x: p.x + d.x * t, y: p.y + d.y * t };
}

export interface FlowGeometry {
  id: FlowId;
  kind: FlowKind;
  /** Quadratic path from the source edge to the tip of the arrow head. */
  d: string;
  start: Point;
  /** Where the line ends (base of the arrow head). */
  end: Point;
  /** Tip of the arrow head (gap before the target node). */
  tip: Point;
  control: Point;
  /** Arrow head polygon "x,y x,y x,y". */
  head: string;
  width: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Point on a quadratic Bézier at t. */
export function quadAt(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

/**
 * Geometry of one flow: the centre line between the two nodes is shifted sideways by its lane,
 * clipped at both node borders (with a gap), bent slightly away from the middle lane and ended
 * by an arrow head whose size follows the stroke width.
 */
export function flowGeometry(layout: SchemaLayout, flow: FlowDef, width: number): FlowGeometry {
  const a = layout.nodes[flow.from];
  const b = layout.nodes[flow.to];
  const ca = center(a);
  const cb = center(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  const len = Math.hypot(dx, dy) || 1;
  const u = { x: dx / len, y: dy / len };
  // a fixed normal per node pair (independent of the direction), so «there» and «back» lanes
  // sit on opposite sides
  const sign = NODE_IDS.indexOf(flow.from) < NODE_IDS.indexOf(flow.to) ? 1 : -1;
  const n = { x: -u.y * sign, y: u.x * sign };
  const off = flow.lane * layout.laneGap;
  const pa = { x: ca.x + n.x * off, y: ca.y + n.y * off };
  const pb = { x: cb.x + n.x * off, y: cb.y + n.y * off };
  const gap = 6 * Math.max(0.6, layout.k);
  const exitA = rayExit(a, pa, u);
  const exitB = rayExit(b, pb, { x: -u.x, y: -u.y });
  const start = { x: exitA.x + u.x * gap, y: exitA.y + u.y * gap };
  const tip = { x: exitB.x - u.x * gap, y: exitB.y - u.y * gap };
  const headLen = Math.max(9, width * 1.5);
  const headHalf = Math.max(6, width * 1.05);
  // a gentle bow away from the pair's middle (none for a single lane)
  const bow = flow.lane * layout.laneGap * 0.35;
  const mid = { x: (start.x + tip.x) / 2 + n.x * bow, y: (start.y + tip.y) / 2 + n.y * bow };
  // end tangent of the curve, for the arrow head
  const tx = tip.x - mid.x;
  const ty = tip.y - mid.y;
  const tl = Math.hypot(tx, ty) || 1;
  const tu = { x: tx / tl, y: ty / tl };
  const end = { x: tip.x - tu.x * headLen * 0.85, y: tip.y - tu.y * headLen * 0.85 };
  const base = { x: tip.x - tu.x * headLen, y: tip.y - tu.y * headLen };
  const left = { x: base.x - tu.y * headHalf, y: base.y + tu.x * headHalf };
  const right = { x: base.x + tu.y * headHalf, y: base.y - tu.x * headHalf };
  const d = `M${r1(start.x)},${r1(start.y)} Q${r1(mid.x)},${r1(mid.y)} ${r1(end.x)},${r1(end.y)}`;
  const head = [tip, left, right].map((p) => `${r1(p.x)},${r1(p.y)}`).join(' ');
  return { id: flow.id, kind: flow.kind, d, start, end, tip, control: mid, head, width };
}

/** Geometry of all seven flows with stroke widths from the example amounts. */
export function allFlowGeometry(layout: SchemaLayout, amounts: FlowAmounts): FlowGeometry[] {
  const max = Math.max(...FLOW_STEPS.map((f) => (f.kind === 'commit' ? 0 : amounts[f.id])));
  return FLOW_STEPS.map((f) => {
    const w = f.kind === 'commit' ? 2.5 : strokeWidth(amounts[f.id], max, layout.mode);
    return flowGeometry(layout, f, w);
  });
}

/** Straight segment between two nodes (structural link), clipped at both borders. */
export function linkSegment(layout: SchemaLayout, from: NodeId, to: NodeId): [Point, Point] {
  const a = layout.nodes[from];
  const b = layout.nodes[to];
  const ca = center(a);
  const cb = center(b);
  const len = Math.hypot(cb.x - ca.x, cb.y - ca.y) || 1;
  const u = { x: (cb.x - ca.x) / len, y: (cb.y - ca.y) / len };
  return [rayExit(a, ca, u), rayExit(b, cb, { x: -u.x, y: -u.y })];
}

/* ---------- Flow labels with collision avoidance ---------- */

export interface LabelBox {
  id: FlowId;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Text anchor point (centre of the box). */
  cx: number;
  cy: number;
}

/** Width of a mono label in px (uppercase, 10.5 px, 0.06em tracking) plus padding. */
export function labelWidth(text: string, fontPx = 10.5): number {
  return Math.ceil(text.length * fontPx * 0.66 + 16);
}

export function overlaps(a: Rect, b: Rect, pad = 0): boolean {
  return (
    a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad
  );
}

const T_FALLBACK = [0.5, 0.36, 0.64, 0.26, 0.74, 0.44, 0.56];

/**
 * Candidate positions along a flow's own path. Parallel lanes between the same two nodes are
 * staggered along the link (the lane on one side early, the other late, measured in one common
 * direction), so «there» and «back» labels do not sit side by side.
 */
export function labelCandidates(flow: Pick<FlowDef, 'from' | 'to' | 'lane'>): number[] {
  const forward = NODE_IDS.indexOf(flow.from) < NODE_IDS.indexOf(flow.to);
  const pref = 0.5 + 0.22 * Math.sign(flow.lane);
  const canonical = [pref, pref - 0.06, pref + 0.06, ...T_FALLBACK];
  const own = canonical.map((t) => Math.min(0.85, Math.max(0.15, forward ? t : 1 - t)));
  return [...new Set(own.map((t) => Math.round(t * 100) / 100))];
}

/**
 * Places a pill label on each visible flow: at its preferred spot if free, otherwise further
 * along the curve, then one or two label heights beside it (on the flow's own side first), so
 * that labels neither overlap each other nor the nodes. Labels that find no free spot keep the
 * best candidate (fewest collisions).
 */
export function placeLabels(
  layout: SchemaLayout,
  geos: FlowGeometry[],
  texts: Partial<Record<FlowId, string>>,
  height = 22,
): LabelBox[] {
  const nodeRects = NODE_IDS.map((id) => layout.nodes[id]);
  const placed: LabelBox[] = [];
  for (const g of geos) {
    const text = texts[g.id];
    if (!text) continue;
    const w = labelWidth(text);
    const flow = FLOW_STEPS.find((f) => f.id === g.id)!;
    // normal of the node pair (same for both directions), to step a label beside its line
    const [lo, hi] =
      NODE_IDS.indexOf(flow.from) < NODE_IDS.indexOf(flow.to)
        ? [flow.from, flow.to]
        : [flow.to, flow.from];
    const ca = center(layout.nodes[lo]);
    const cb = center(layout.nodes[hi]);
    const len = Math.hypot(cb.x - ca.x, cb.y - ca.y) || 1;
    const n = { x: -(cb.y - ca.y) / len, y: (cb.x - ca.x) / len };
    const side = flow.lane < 0 ? -1 : 1;
    const d = height + 4;
    const offsets = [0, side * d, -side * d, side * 2 * d, -side * 2 * d];
    let best: LabelBox | null = null;
    let bestHits = Number.POSITIVE_INFINITY;
    search: for (const off of offsets) {
      for (const t of labelCandidates(flow)) {
        const q = quadAt(g.start, g.control, g.end, t);
        const p = { x: q.x + n.x * off, y: q.y + n.y * off };
        const box: LabelBox = {
          id: g.id,
          x: Math.min(Math.max(p.x - w / 2, 0), layout.w - w),
          y: Math.min(Math.max(p.y - height / 2, 0), layout.h - height),
          w,
          h: height,
          cx: 0,
          cy: 0,
        };
        box.cx = box.x + w / 2;
        box.cy = box.y + height / 2;
        const hits =
          placed.filter((o) => overlaps(o, box, 3)).length +
          nodeRects.filter((r) => overlaps(r, box)).length;
        if (hits < bestHits) {
          best = box;
          bestHits = hits;
        }
        if (hits === 0) break search;
      }
    }
    if (best) placed.push(best);
  }
  return placed;
}
