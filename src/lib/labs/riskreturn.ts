/**
 * Risiko-Rendite-Karte (docs/MASTER_PROMPT.md §8.9): strategies as fields on two QUALITATIVE axes
 * (illiquidity / duration and typical return target, «niedrig · mittel · hoch»). There is no
 * sourced data behind the positions: they are an own assessment and the UI says so.
 *
 * Pure data and geometry: levels per strategy, two hand-tuned layouts (wide and a portrait phone
 * layout) in plot units 0…1 (y upwards), scaled to pixels, plus the Core → Opportunistic bands.
 * Tests check that fields never overlap, sit in the zone of their stated level and that the bands
 * do not run through other fields.
 */

export type FamilyId = 'pe' | 'credit' | 'infra' | 're' | 'sec';
export type StrategyId =
  | 'venture'
  | 'growth'
  | 'buyout'
  | 'credit-senior'
  | 'credit-mezz'
  | 'infra-core'
  | 'infra-coreplus'
  | 'infra-valueadd'
  | 'infra-opp'
  | 're-core'
  | 're-coreplus'
  | 're-valueadd'
  | 're-opp'
  | 'secondaries';

/** Qualitative level on a five-step scale (shown as «niedrig» … «hoch»). */
export type Level = 'low' | 'lowMid' | 'mid' | 'midHigh' | 'high';
export const LEVELS: readonly Level[] = ['low', 'lowMid', 'mid', 'midHigh', 'high'];

export const FAMILIES: readonly FamilyId[] = ['pe', 'credit', 'infra', 're', 'sec'];

export interface ModuleRef {
  slug: string;
  section: '1' | '2' | '3' | '4';
}

export interface StrategyDef {
  id: StrategyId;
  family: FamilyId;
  /** Illiquidity / duration (x). */
  illiq: Level;
  /** Typical return target (y). */
  ret: Level;
  /** GP atlas ids whose data (strategies, dna, sector) names this strategy. */
  gps: string[];
  modules: ModuleRef[];
}

/**
 * Keyboard and table order: by family (Private Equity, Credit, Infrastruktur, Real Estate,
 * Secondaries), within a family from low to high return target.
 */
export const STRATEGIES: readonly StrategyDef[] = [
  {
    id: 'buyout',
    family: 'pe',
    illiq: 'midHigh',
    ret: 'midHigh',
    gps: ['kkr', 'francisco', 'permira'],
    modules: [
      { slug: '07-spektrum', section: '2' },
      { slug: '04-buyout-lbo', section: '1' },
    ],
  },
  {
    id: 'growth',
    family: 'pe',
    illiq: 'midHigh',
    ret: 'high',
    gps: ['kkr', 'blackstone', 'bain'],
    modules: [{ slug: '07-spektrum', section: '1' }],
  },
  {
    id: 'venture',
    family: 'pe',
    illiq: 'high',
    ret: 'high',
    gps: ['bain'],
    modules: [{ slug: '07-spektrum', section: '1' }],
  },
  {
    id: 'credit-senior',
    family: 'credit',
    illiq: 'low',
    ret: 'low',
    gps: ['blackstone', 'partners', 'brookfield'],
    modules: [
      { slug: '08-private-credit', section: '1' },
      { slug: '08-private-credit', section: '2' },
    ],
  },
  {
    id: 'credit-mezz',
    family: 'credit',
    illiq: 'lowMid',
    ret: 'mid',
    gps: ['kkr', 'bain'],
    modules: [{ slug: '08-private-credit', section: '2' }],
  },
  {
    id: 'infra-core',
    family: 'infra',
    illiq: 'high',
    ret: 'low',
    gps: ['brookfield', 'partners'],
    modules: [{ slug: '07-spektrum', section: '3' }],
  },
  {
    id: 'infra-coreplus',
    family: 'infra',
    illiq: 'midHigh',
    ret: 'lowMid',
    gps: ['brookfield', 'kkr'],
    modules: [{ slug: '07-spektrum', section: '3' }],
  },
  {
    id: 'infra-valueadd',
    family: 'infra',
    illiq: 'midHigh',
    ret: 'mid',
    gps: ['kkr', 'partners', 'cvc'],
    modules: [{ slug: '07-spektrum', section: '3' }],
  },
  {
    id: 'infra-opp',
    family: 'infra',
    illiq: 'midHigh',
    ret: 'midHigh',
    gps: ['brookfield'],
    modules: [{ slug: '07-spektrum', section: '3' }],
  },
  {
    id: 're-core',
    family: 're',
    illiq: 'low',
    ret: 'low',
    gps: ['blackstone', 'brookfield'],
    modules: [{ slug: '07-spektrum', section: '4' }],
  },
  {
    id: 're-coreplus',
    family: 're',
    illiq: 'lowMid',
    ret: 'lowMid',
    gps: ['blackstone', 'kkr'],
    modules: [{ slug: '07-spektrum', section: '4' }],
  },
  {
    id: 're-valueadd',
    family: 're',
    illiq: 'mid',
    ret: 'mid',
    gps: ['blackstone', 'kkr'],
    modules: [{ slug: '07-spektrum', section: '4' }],
  },
  {
    id: 're-opp',
    family: 're',
    illiq: 'midHigh',
    ret: 'midHigh',
    gps: ['blackstone', 'brookfield'],
    modules: [{ slug: '07-spektrum', section: '4' }],
  },
  {
    id: 'secondaries',
    family: 'sec',
    illiq: 'lowMid',
    ret: 'mid',
    gps: ['partners', 'carlyle', 'cvc'],
    modules: [{ slug: '09-secondaries-evergreen', section: '1' }],
  },
];

export function getStrategy(id: StrategyId): StrategyDef {
  const s = STRATEGIES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown strategy: ${id}`);
  return s;
}

/** Strategies visible under a family filter ('all' = every strategy). */
export function visibleStrategies(filter: FamilyId | 'all'): StrategyDef[] {
  return STRATEGIES.filter((s) => filter === 'all' || s.family === filter);
}

/**
 * Selection after a filter change: keep the current strategy if it stays visible, otherwise the
 * first one of the filtered family.
 */
export function selectionAfterFilter(current: StrategyId, filter: FamilyId | 'all'): StrategyId {
  const vis = visibleStrategies(filter);
  if (vis.some((s) => s.id === current)) return current;
  return vis[0]!.id;
}

/* ---------- Zones ---------- */

/**
 * Allowed interval of a field centre (plot units 0…1) for a level, with a small tolerance across
 * the thirds «niedrig · mittel · hoch»: the intermediate levels sit around a third boundary.
 */
export function levelInterval(level: Level, tol = 0.05): [number, number] {
  const third = 1 / 3;
  switch (level) {
    case 'low':
      return [0, third + tol];
    case 'lowMid':
      return [0.2 - tol, 0.47 + tol];
    case 'mid':
      return [third - tol, 2 * third + tol];
    case 'midHigh':
      return [0.53 - tol, 0.8 + tol];
    case 'high':
      return [2 * third - tol, 1];
  }
}

/* ---------- Layouts ---------- */

export type MapMode = 'wide' | 'narrow';

/** Field rectangle in plot units: x0, x1 (left → right), y0, y1 (bottom → top). */
type UnitRect = [number, number, number, number];

const WIDE: Record<StrategyId, UnitRect> = {
  'credit-senior': [0.02, 0.19, 0.04, 0.15],
  're-core': [0.21, 0.38, 0.04, 0.15],
  'infra-core': [0.78, 0.97, 0.04, 0.15],
  're-coreplus': [0.27, 0.45, 0.19, 0.3],
  'infra-coreplus': [0.66, 0.85, 0.19, 0.3],
  'credit-mezz': [0.09, 0.27, 0.34, 0.45],
  secondaries: [0.29, 0.47, 0.34, 0.45],
  're-valueadd': [0.49, 0.67, 0.34, 0.45],
  'infra-valueadd': [0.7, 0.88, 0.34, 0.45],
  're-opp': [0.48, 0.66, 0.49, 0.6],
  'infra-opp': [0.7, 0.88, 0.49, 0.6],
  buyout: [0.44, 0.64, 0.64, 0.75],
  growth: [0.52, 0.71, 0.82, 0.94],
  venture: [0.78, 0.98, 0.82, 0.94],
};

/** Portrait layout for phones: ten rows, at most three fields per row. */
const NARROW: Record<StrategyId, UnitRect> = {
  'credit-senior': [0.01, 0.31, 0.015, 0.09],
  'infra-core': [0.69, 0.99, 0.015, 0.09],
  're-core': [0.17, 0.47, 0.115, 0.19],
  'infra-coreplus': [0.6, 0.9, 0.115, 0.19],
  're-coreplus': [0.3, 0.6, 0.205, 0.28],
  'credit-mezz': [0.01, 0.31, 0.32, 0.395],
  're-valueadd': [0.34, 0.64, 0.32, 0.395],
  'infra-valueadd': [0.67, 0.97, 0.32, 0.395],
  secondaries: [0.05, 0.37, 0.415, 0.49],
  're-opp': [0.42, 0.72, 0.51, 0.585],
  'infra-opp': [0.64, 0.94, 0.605, 0.68],
  buyout: [0.34, 0.64, 0.7, 0.775],
  growth: [0.36, 0.66, 0.84, 0.915],
  venture: [0.69, 0.99, 0.84, 0.915],
};

const UNIT: Record<MapMode, Record<StrategyId, UnitRect>> = { wide: WIDE, narrow: NARROW };

/** The empty top-left corner (high return, little lock-up) that carries the «no free lunch» note. */
const EMPTY: Record<MapMode, UnitRect> = {
  wide: [0.02, 0.4, 0.52, 0.86],
  narrow: [0.01, 0.31, 0.54, 0.9],
};

/** Mode for a measured width: the portrait layout below 640 px. */
export function mapMode(width: number): MapMode {
  return width < 640 ? 'narrow' : 'wide';
}

/** Short family and strategy labels below 820 px (the fields get too narrow for the long ones). */
export function compactLabels(width: number): boolean {
  return width < 820;
}

export interface FieldBox {
  id: StrategyId;
  family: FamilyId;
  /** Pixel box (y downwards). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Centre in pixels. */
  cx: number;
  cy: number;
  /** Centre in plot units (y upwards), for the zone checks. */
  ux: number;
  uy: number;
}

export interface MapLayout {
  mode: MapMode;
  w: number;
  h: number;
  /** Plot area in pixels. */
  plot: { x: number; y: number; w: number; h: number };
  fields: FieldBox[];
  /** Positions of the third boundaries and zone centres on both axes (pixels). */
  xThirds: [number, number];
  yThirds: [number, number];
  xZones: [number, number, number];
  yZones: [number, number, number];
  /** Band paths (Core → Opportunistic) for Infrastruktur and Real Estate. */
  bands: Record<'infra' | 're', { d: string; points: Array<[number, number]> }>;
  /** Empty corner for the note (pixels). */
  empty: Box;
}

/** Plot margins in px: room for the axis titles and zone labels. */
const MARGIN: Record<MapMode, { l: number; r: number; t: number; b: number }> = {
  wide: { l: 34, r: 8, t: 10, b: 44 },
  narrow: { l: 22, r: 2, t: 6, b: 42 },
};

/** Height of the map for a width: landscape on wide screens, portrait on phones. */
export function mapHeight(width: number, mode: MapMode = mapMode(width)): number {
  if (mode === 'narrow') return Math.round(Math.max(640, Math.min(720, width * 2)));
  return Math.round(Math.max(460, Math.min(580, width * 0.6)));
}

const BAND_ORDER: Record<'infra' | 're', StrategyId[]> = {
  infra: ['infra-core', 'infra-coreplus', 'infra-valueadd', 'infra-opp'],
  re: ['re-core', 're-coreplus', 're-valueadd', 're-opp'],
};

const f1 = (v: number) => Math.round(v * 10) / 10;

/** Smooth path through points (Catmull-Rom converted to cubic Béziers). */
export function smoothPath(pts: Array<[number, number]>): string {
  if (pts.length === 0) return '';
  const [x0, y0] = pts[0]!;
  let d = `M${f1(x0)},${f1(y0)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f1(c1x)},${f1(c1y)} ${f1(c2x)},${f1(c2y)} ${f1(p2[0])},${f1(p2[1])}`;
  }
  return d;
}

/** The map scaled to `width` × `height` px. */
export function mapLayout(
  width: number,
  height: number = mapHeight(width),
  mode: MapMode = mapMode(width),
): MapLayout {
  const m = MARGIN[mode];
  const plot = {
    x: m.l,
    y: m.t,
    w: Math.max(1, width - m.l - m.r),
    h: Math.max(1, height - m.t - m.b),
  };
  const px = (u: number) => plot.x + u * plot.w;
  const py = (u: number) => plot.y + (1 - u) * plot.h;
  const unit = UNIT[mode];
  const fields: FieldBox[] = STRATEGIES.map((s) => {
    const [x0, x1, y0, y1] = unit[s.id];
    const x = px(x0);
    const y = py(y1);
    const w = (x1 - x0) * plot.w;
    const h = (y1 - y0) * plot.h;
    return {
      id: s.id,
      family: s.family,
      x,
      y,
      w,
      h,
      cx: x + w / 2,
      cy: y + h / 2,
      ux: (x0 + x1) / 2,
      uy: (y0 + y1) / 2,
    };
  });
  const byId = new Map(fields.map((f) => [f.id, f]));
  const band = (fam: 'infra' | 're') => {
    const points = BAND_ORDER[fam].map((id) => {
      const f = byId.get(id)!;
      return [f.cx, f.cy] as [number, number];
    });
    return { d: smoothPath(points), points };
  };
  return {
    mode,
    w: width,
    h: height,
    plot,
    fields,
    xThirds: [px(1 / 3), px(2 / 3)],
    yThirds: [py(1 / 3), py(2 / 3)],
    xZones: [px(1 / 6), px(0.5), px(5 / 6)],
    yZones: [py(1 / 6), py(0.5), py(5 / 6)],
    bands: { infra: band('infra'), re: band('re') },
    empty: (() => {
      const [x0, x1, y0, y1] = EMPTY[mode];
      return { x: px(x0), y: py(y1), w: (x1 - x0) * plot.w, h: (y1 - y0) * plot.h };
    })(),
  };
}

/** Raw unit rectangles of a mode (for tests). */
export function unitRects(mode: MapMode): Record<StrategyId, UnitRect> {
  return UNIT[mode];
}

/** Raw unit rectangle of the empty corner (for tests). */
export function emptyRect(mode: MapMode): UnitRect {
  return EMPTY[mode];
}

/** Index 1…5 of a level (for the small level meter). */
export function levelIndex(level: Level): number {
  return LEVELS.indexOf(level) + 1;
}

/** Third (0 = niedrig, 1 = mittel, 2 = hoch) a unit coordinate falls into. */
export function zoneOf(u: number): 0 | 1 | 2 {
  return u < 1 / 3 ? 0 : u < 2 / 3 ? 1 : 2;
}

/* ---------- Geometry checks (used by the tests and the label fit) ---------- */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function boxesOverlap(a: Box, b: Box, gap = 0): boolean {
  return (
    a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap
  );
}

/** True if the segment p→q passes through the box (Liang–Barsky clipping). */
export function segmentHitsBox(p: [number, number], q: [number, number], b: Box): boolean {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  let t0 = 0;
  let t1 = 1;
  const clip = (pp: number, qq: number): boolean => {
    if (pp === 0) return qq >= 0;
    const r = qq / pp;
    if (pp < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return (
    clip(-dx, p[0] - b.x) &&
    clip(dx, b.x + b.w - p[0]) &&
    clip(-dy, p[1] - b.y) &&
    clip(dy, b.y + b.h - p[1]) &&
    t0 <= t1
  );
}

/** Estimated width of a label in px (Plus Jakarta Sans bold ≈ 0.6 em per character). */
export function textWidth(text: string, fontPx: number, em = 0.6): number {
  return text.length * fontPx * em;
}
