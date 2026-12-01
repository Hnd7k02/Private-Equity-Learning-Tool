/**
 * Squarified treemap (Bruls, Huizing, van Wijk 2000) for the market-size figure of module 01
 * (docs/MASTER_PROMPT.md §8.12). Pure: values in, rectangles out. Tiles keep their area
 * proportional to the value and stay as close to squares as the algorithm allows.
 */

export interface TreemapItem {
  id: string;
  value: number;
}

export interface TreemapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TreemapTile extends TreemapRect {
  id: string;
  value: number;
}

/** Worst aspect ratio of a row of areas laid along a side of length `side`. */
export function worstRatio(areas: number[], side: number): number {
  if (areas.length === 0 || !(side > 0)) return Number.POSITIVE_INFINITY;
  const sum = areas.reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return Number.POSITIVE_INFINITY;
  const max = Math.max(...areas);
  const min = Math.min(...areas);
  const s2 = side * side;
  const sum2 = sum * sum;
  return Math.max((s2 * max) / sum2, sum2 / (s2 * min));
}

/** Lays one row of areas along the shorter side of `rect`; returns the tiles and the rest. */
function layoutRow(
  row: Array<{ id: string; value: number; area: number }>,
  rect: TreemapRect,
): { tiles: TreemapTile[]; rest: TreemapRect } {
  const sum = row.reduce((a, r) => a + r.area, 0);
  const tiles: TreemapTile[] = [];
  if (rect.w >= rect.h) {
    // column on the left, stacked top to bottom
    const colW = rect.h > 0 ? sum / rect.h : 0;
    let y = rect.y;
    for (const r of row) {
      const h = colW > 0 ? r.area / colW : 0;
      tiles.push({ id: r.id, value: r.value, x: rect.x, y, w: colW, h });
      y += h;
    }
    return {
      tiles,
      rest: { x: rect.x + colW, y: rect.y, w: Math.max(0, rect.w - colW), h: rect.h },
    };
  }
  // row on top, left to right
  const rowH = rect.w > 0 ? sum / rect.w : 0;
  let x = rect.x;
  for (const r of row) {
    const w = rowH > 0 ? r.area / rowH : 0;
    tiles.push({ id: r.id, value: r.value, x, y: rect.y, w, h: rowH });
    x += w;
  }
  return { tiles, rest: { x: rect.x, y: rect.y + rowH, w: rect.w, h: Math.max(0, rect.h - rowH) } };
}

/**
 * Squarified layout of `items` in `rect`. Items with a value ≤ 0 or not finite are dropped;
 * the rest is sorted by value (largest first, ties by id for a stable result).
 */
export function squarify(items: TreemapItem[], rect: TreemapRect): TreemapTile[] {
  const valid = items
    .filter((i) => Number.isFinite(i.value) && i.value > 0)
    .sort((a, b) => b.value - a.value || a.id.localeCompare(b.id));
  const total = valid.reduce((a, i) => a + i.value, 0);
  const areaTotal = Math.max(0, rect.w) * Math.max(0, rect.h);
  if (!(total > 0) || !(areaTotal > 0)) return [];
  const scaled = valid.map((i) => ({ ...i, area: (i.value / total) * areaTotal }));
  const out: TreemapTile[] = [];
  let free: TreemapRect = { ...rect };
  let row: typeof scaled = [];
  let i = 0;
  while (i < scaled.length) {
    const item = scaled[i]!;
    const side = Math.min(free.w, free.h);
    const current = row.map((r) => r.area);
    if (
      row.length === 0 ||
      worstRatio([...current, item.area], side) <= worstRatio(current, side)
    ) {
      row.push(item);
      i++;
    } else {
      const { tiles, rest } = layoutRow(row, free);
      out.push(...tiles);
      free = rest;
      row = [];
    }
  }
  if (row.length) out.push(...layoutRow(row, free).tiles);
  return out;
}

/** Aspect ratio of a tile (≥ 1; ∞ for a degenerate tile). */
export function aspect(t: TreemapRect): number {
  if (!(t.w > 0) || !(t.h > 0)) return Number.POSITIVE_INFINITY;
  return Math.max(t.w / t.h, t.h / t.w);
}

/* ---------- Market model for the figure ---------- */

export interface SegmentLike {
  id: string;
  label: string;
  usdBn: number;
  asOf: string;
  sourceId: string;
}

export interface MarketModel<S extends SegmentLike> {
  segments: Array<S & { share: number }>;
  total: number;
  /** Distinct source ids in order of first use. */
  sources: string[];
  /** Distinct dates (ISO) in order of first use. */
  dates: string[];
}

/** Sorted segments with their share of the total, plus the sources and dates for the caption. */
export function marketModel<S extends SegmentLike>(segments: readonly S[]): MarketModel<S> {
  const valid = segments.filter((s) => Number.isFinite(s.usdBn) && s.usdBn > 0);
  const total = valid.reduce((a, s) => a + s.usdBn, 0);
  const sorted = [...valid].sort((a, b) => b.usdBn - a.usdBn || a.id.localeCompare(b.id));
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
  return {
    segments: sorted.map((s) => ({ ...s, share: total > 0 ? s.usdBn / total : 0 })),
    total,
    sources: uniq(sorted.map((s) => s.sourceId)),
    dates: uniq(sorted.map((s) => s.asOf)),
  };
}

export interface TileText {
  /** Label and value, label only, or nothing (the button name, tooltip and table carry it). */
  show: 'full' | 'label' | 'none';
  /** Text turned by 90° in tall, narrow tiles. */
  vertical: boolean;
  /** Label lines (a label with a space may wrap to two lines). */
  lines: 1 | 2;
}

/**
 * Which text a tile can show, for a 13 px label and a 12 px mono value: one line if it fits,
 * two lines for a two-word label, turned by 90° in tall narrow tiles, otherwise nothing. The
 * value is only shown where it fits on its own line (it never wraps).
 */
export function tileText(t: TreemapRect, label: string, value = ''): TileText {
  const px = (chars: number) => chars * 7.4 + 22;
  const one = px(label.length);
  const val = value.length * 7.3 + 22;
  const words = label.split(/\s+/).filter(Boolean);
  const two = words.length > 1 ? px(Math.max(...words.map((w) => w.length))) : Infinity;
  const across = t.w;
  const along = t.h;
  if (across >= one && across >= val && t.h >= 54)
    return { show: 'full', vertical: false, lines: 1 };
  if (across >= two && across >= val && t.h >= 72)
    return { show: 'full', vertical: false, lines: 2 };
  if (across >= one && t.h >= 32) return { show: 'label', vertical: false, lines: 1 };
  if (across >= two && t.h >= 50) return { show: 'label', vertical: false, lines: 2 };
  if (along >= one && along >= val && t.w >= 54) return { show: 'full', vertical: true, lines: 1 };
  if (along >= one && t.w >= 32) return { show: 'label', vertical: true, lines: 1 };
  return { show: 'none', vertical: false, lines: 1 };
}

/** Height of the treemap for a width: nearly square on phones, wide on larger screens. */
export function treemapHeight(w: number): number {
  if (w < 560) return Math.round(Math.max(280, w * 1.05));
  return Math.round(Math.max(260, Math.min(420, w * 0.52)));
}
