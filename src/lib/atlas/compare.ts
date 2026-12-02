/**
 * Comparison of 2–3 houses (§9 Vergleich): selection from the URL, rows in the same field order
 * and which rows differ. Categorical rows differ when not all values are equal; sector levels and
 * positions are flagged when the spread is large.
 */
import type { AxisId, Gp } from '@/data/gp/types';

export const DEFAULT_COMPARE = ['blackstone', 'kkr', 'partners'] as const;
export const COMPARE_PARAMS = ['a', 'b', 'c'] as const;

/**
 * Reads the selection from a query string (?a=kkr&b=eqt&c=…). Unknown or duplicate ids are
 * dropped; with fewer than two valid ids the defaults fill up.
 */
export function parseCompare(
  search: string,
  known: readonly string[],
  defaults: readonly string[] = DEFAULT_COMPARE,
): string[] {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const out: string[] = [];
  for (const k of COMPARE_PARAMS) {
    const v = params.get(k);
    if (v && known.includes(v) && !out.includes(v)) out.push(v);
  }
  if (out.length >= 2) return out.slice(0, 3);
  // Nothing (valid) in the URL: all defaults; one house: fill up to two.
  const target = out.length === 0 ? 3 : 2;
  for (const d of defaults) {
    if (out.length >= target) break;
    if (known.includes(d) && !out.includes(d)) out.push(d);
  }
  return out;
}

export function compareQuery(ids: readonly string[]): string {
  const p = new URLSearchParams();
  ids.slice(0, 3).forEach((id, i) => p.set(COMPARE_PARAMS[i]!, id));
  return `?${p.toString()}`;
}

/**
 * Changes one slot. Picking a house that another slot already shows swaps the two; an empty value
 * removes the slot (only the third one may be empty).
 */
export function setSlot(ids: readonly string[], slot: number, id: string | null): string[] {
  const out = [...ids];
  if (id === null || id === '') {
    if (slot >= 2) out.splice(slot, 1);
    return out;
  }
  const other = out.indexOf(id);
  if (other >= 0 && other !== slot) {
    if (slot < out.length) out[other] = out[slot]!;
    else out.splice(other, 1);
  }
  if (slot < out.length) out[slot] = id;
  else out.push(id);
  return out;
}

/**
 * Which values stand out: those that differ from the most frequent value. Nothing when all are
 * equal; everything when no value repeats (BX = KKR = «USA», PG = «Schweiz» → only PG).
 */
export function outliers(values: readonly (string | number | null)[]): boolean[] {
  const count = new Map<string | number | null, number>();
  for (const v of values) count.set(v, (count.get(v) ?? 0) + 1);
  const top = Math.max(0, ...count.values());
  if (top <= 1) return values.map(() => values.length > 1);
  if (top === values.length) return values.map(() => false);
  return values.map((v) => count.get(v)! < top);
}

export function allEqual(values: readonly (string | number | null)[]): boolean {
  return values.every((v) => v === values[0]);
}

export type CategoricalKey = 'region' | 'segment' | 'spec' | 'listing' | 'founded';

export function categorical(g: Gp, key: CategoricalKey): string {
  if (key === 'listing') return g.listing ? `${g.listing.exchange}: ${g.listing.ticker}` : '';
  if (key === 'founded') return String(g.founded);
  if (key === 'region') return g.regionLabel;
  return g[key];
}

/** Listing differs: listed vs partner-owned, or a different exchange (the ticker always differs). */
export function listingDiffers(gps: readonly Gp[]): boolean {
  return !allEqual(gps.map((g) => (g.listing ? g.listing.exchange : 'private')));
}

export interface SpreadRow {
  values: number[];
  spread: number;
  differs: boolean;
}

/** Sector levels side by side; flagged when two houses are at least two levels apart. */
export function heatRows(gps: readonly Gp[], sectors: number): SpreadRow[] {
  return Array.from({ length: sectors }, (_, i) => {
    const values = gps.map((g) => g.heat[i]?.level ?? 0);
    const spread = Math.max(...values) - Math.min(...values);
    return { values, spread, differs: spread >= 2 };
  });
}

/**
 * The house closest to `id` on two axes (Euclidean distance of the 0–100 positions), as a
 * sensible comparison partner from the matrix; ties go to the name order. Null when alone.
 */
export function nearestHouse(
  gps: readonly Gp[],
  id: string,
  axes: { x: AxisId; y: AxisId },
): string | null {
  const me = gps.find((g) => g.id === id);
  if (!me) return null;
  let best: Gp | null = null;
  let bestD = Infinity;
  for (const g of gps) {
    if (g.id === id) continue;
    const d = Math.hypot(g.pos[axes.x] - me.pos[axes.x], g.pos[axes.y] - me.pos[axes.y]);
    if (d < bestD || (d === bestD && best && g.name.localeCompare(best.name) < 0)) {
      best = g;
      bestD = d;
    }
  }
  return best?.id ?? null;
}

/** Positions side by side; flagged when two houses are at least `threshold` points apart. */
export function positionRows(
  gps: readonly Gp[],
  axes: readonly AxisId[],
  threshold = 30,
): SpreadRow[] {
  return axes.map((a) => {
    const values = gps.map((g) => g.pos[a]);
    const spread = Math.max(...values) - Math.min(...values);
    return { values, spread, differs: spread >= threshold };
  });
}
