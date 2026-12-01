/**
 * Gallery filters and sorting (§9 Galerie): region, size segment, specialisation, listing; sort by
 * AuM, founding year or name. Pure functions on the house list; the gallery island and the static
 * fallback use the same order.
 */
import type { Gp } from '@/data/gp/types';

/** Size segments from large to small (values of `segment` in the data). */
export const SEGMENT_ORDER = ['Mega-Cap', 'Large', 'Upper-Mid', 'Mid-Market'] as const;
/** Specialisation values of the data. */
export const SPEC_ORDER = ['Generalist', 'Spezialist', 'Thematisch'] as const;

export type Listed = 'listed' | 'private';
export type SortKey = 'aum' | 'founded' | 'name';
export const SORT_KEYS: SortKey[] = ['aum', 'founded', 'name'];

export interface GalleryFilter {
  region: string | null;
  segment: string | null;
  spec: string | null;
  listed: Listed | null;
}

export const NO_FILTER: GalleryFilter = { region: null, segment: null, spec: null, listed: null };

export function isListed(g: Pick<Gp, 'listing'>): boolean {
  return g.listing !== null;
}

export function matches(g: Gp, f: GalleryFilter): boolean {
  if (f.region !== null && g.region !== f.region) return false;
  if (f.segment !== null && g.segment !== f.segment) return false;
  if (f.spec !== null && g.spec !== f.spec) return false;
  if (f.listed !== null && (f.listed === 'listed') !== isListed(g)) return false;
  return true;
}

function byName(a: Gp, b: Gp): number {
  return a.name.localeCompare(b.name, 'de');
}

/** Sorts a copy: AuM largest first (houses without a number last), founding oldest first, name A–Z. */
export function sortGps(gps: readonly Gp[], key: SortKey): Gp[] {
  const out = [...gps];
  if (key === 'name') return out.sort(byName);
  if (key === 'founded') return out.sort((a, b) => a.founded - b.founded || byName(a, b));
  return out.sort((a, b) => {
    const va = a.aum.usdBn;
    const vb = b.aum.usdBn;
    if (va === null && vb === null) return byName(a, b);
    if (va === null) return 1;
    if (vb === null) return -1;
    return vb - va || byName(a, b);
  });
}

export function applyGallery(gps: readonly Gp[], f: GalleryFilter, key: SortKey): Gp[] {
  return sortGps(
    gps.filter((g) => matches(g, f)),
    key,
  );
}

/** Values present in the data for one filter group, in a stable, meaningful order. */
export function filterOptions(gps: readonly Gp[]): {
  region: string[];
  segment: string[];
  spec: string[];
  listed: Listed[];
} {
  const uniq = (xs: string[]) => [...new Set(xs)];
  const ordered = (order: readonly string[], present: string[]) => [
    ...order.filter((x) => present.includes(x)),
    ...present.filter((x) => !order.includes(x)).sort(),
  ];
  const listed: Listed[] = [];
  if (gps.some(isListed)) listed.push('listed');
  if (gps.some((g) => !isListed(g))) listed.push('private');
  return {
    region: uniq(gps.map((g) => g.region)),
    segment: ordered(SEGMENT_ORDER, uniq(gps.map((g) => g.segment))),
    spec: ordered(SPEC_ORDER, uniq(gps.map((g) => g.spec))),
    listed,
  };
}

/** Toggles one filter group: picking the active value again clears the group. */
export function toggleFilter<K extends keyof GalleryFilter>(
  f: GalleryFilter,
  key: K,
  value: GalleryFilter[K],
): GalleryFilter {
  return { ...f, [key]: f[key] === value ? null : value };
}

export function activeFilterCount(f: GalleryFilter): number {
  return Object.values(f).filter((v) => v !== null).length;
}
