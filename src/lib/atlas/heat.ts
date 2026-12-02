/**
 * Sector DNA and heatmap helpers (§9 Heatmap, Profil): sorting by a sector, strongest sectors,
 * text alternatives. Heat levels 0–3 = Selective, Active, Strong, Core Edge (meta.heatLevels) are
 * own estimates; the UI says so.
 */
import type { Gp } from '@/data/gp/types';

export type HeatSort = { by: 'name' } | { by: 'sector'; index: number; dir: 'desc' | 'asc' };

export const DEFAULT_HEAT_SORT: HeatSort = { by: 'name' };

/** Sorted copy: by the level in one sector (ties by name) or by name. */
export function sortByHeat(gps: readonly Gp[], sort: HeatSort): Gp[] {
  const byName = (a: Gp, b: Gp) => a.name.localeCompare(b.name, 'de');
  if (sort.by === 'name') return [...gps].sort(byName);
  const lv = (g: Gp) => g.heat[sort.index]?.level ?? 0;
  const sign = sort.dir === 'desc' ? -1 : 1;
  return [...gps].sort((a, b) => sign * (lv(a) - lv(b)) || byName(a, b));
}

/** Clicking a sector header: first descending (strongest first), again ascending. */
export function nextHeatSort(cur: HeatSort, index: number): HeatSort {
  if (cur.by === 'sector' && cur.index === index) {
    return { by: 'sector', index, dir: cur.dir === 'desc' ? 'asc' : 'desc' };
  }
  return { by: 'sector', index, dir: 'desc' };
}

/** Index of the sectors with the highest level (Core Edge first), in sector order. */
export function strongestSectors(g: Pick<Gp, 'heat'>): number[] {
  const max = Math.max(...g.heat.map((h) => h.level));
  return g.heat.map((h, i) => (h.level === max ? i : -1)).filter((i) => i >= 0);
}

/** Default selection in the DNA grid: the first strongest sector with evidence, else the first. */
export function defaultSector(g: Pick<Gp, 'heat'>): number {
  const strong = strongestSectors(g);
  return strong.find((i) => (g.heat[i]?.evidence ?? '').trim() !== '') ?? strong[0] ?? 0;
}

/**
 * "Software: Stufe 1 von 3, aktiv; Healthcare: …" for aria labels: `levels` are the spoken
 * level texts (German glosses from the dictionary), one per level 0–3.
 */
export function dnaSummary(
  g: Pick<Gp, 'heat'>,
  sectors: readonly string[],
  levels: readonly string[],
): string {
  return g.heat.map((h, i) => `${sectors[i] ?? ''}: ${levels[h.level] ?? ''}`).join('; ');
}

/** Number of houses per level in one sector (column summary of the heatmap). */
export function levelCounts(gps: readonly Gp[], index: number): [number, number, number, number] {
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (const g of gps) {
    const lv = g.heat[index]?.level;
    if (lv !== undefined) out[lv]++;
  }
  return out;
}

/** Short sector labels for narrow layouts (design C-Start: SW HC IND CON FIN INFRA). */
export const SECTOR_SHORT = ['SW', 'HC', 'IND', 'CON', 'FIN', 'INFRA'] as const;
