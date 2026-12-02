/**
 * One icon set for the whole site (Phase D, «einheitliches Icon-Set»): inline SVG strokes on a
 * 20 × 20 grid with a 2 px safe area, round caps and joins, `currentColor`. Three sizes: 14
 * (inside buttons), 16 (chips, list rows) and 20 (standalone). The stroke gets slightly
 * heavier at the small sizes so all three render at about 1.6–1.75 px.
 *
 * Use it through `Icon.astro` (static markup), `Icon.tsx` (Preact islands) or `iconSvg()`
 * (vanilla client scripts). Icons are always decorative (`aria-hidden`): the accessible name
 * comes from the button or link around them.
 */
export interface IconDef {
  /** Path data on the 20 × 20 grid; several subpaths are fine. */
  d: string;
  /** Filled instead of stroked (only `play`). */
  fill?: boolean;
  /** Stroke width on the 20 grid, when the default would look too light (dots). */
  sw?: number;
}

export const ICONS = {
  'arrow-right': { d: 'M4 10h12M11 5l5 5-5 5' },
  'arrow-left': { d: 'M16 10H4M9 5l-5 5 5 5' },
  'arrow-up-right': { d: 'M6 14l8-8M7.5 6H14v6.5' },
  'arrow-down': { d: 'M10 4v12M5 11l5 5 5-5' },
  'chevron-down': { d: 'M5 7.5l5 5 5-5' },
  'chevron-up': { d: 'M5 12.5l5-5 5 5' },
  'chevron-left': { d: 'M12.5 5l-5 5 5 5' },
  'chevron-right': { d: 'M7.5 5l5 5-5 5' },
  play: {
    d: 'M6.5 4.6v10.8a.6.6 0 0 0 .9.5l8.6-5.4a.6.6 0 0 0 0-1L7.4 4.1a.6.6 0 0 0-.9.5z',
    fill: true,
  },
  pause: { d: 'M7 5v10M13 5v10' },
  check: { d: 'M4.5 10.5l3.5 3.5 7.5-8' },
  plus: { d: 'M10 4v12M4 10h12' },
  minus: { d: 'M4 10h12' },
  close: { d: 'M5 5l10 10M15 5L5 15' },
  clock: { d: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM10 6.5V10l2.5 1.5' },
  layers: { d: 'M10 3l7 3.5-7 3.5-7-3.5zM3 10l7 3.5 7-3.5M3 13.5l7 3.5 7-3.5' },
  flask: {
    d: 'M7.5 3h5M8.5 3v4.6l-4.3 7.2a1.4 1.4 0 0 0 1.2 2.2h9.2a1.4 1.4 0 0 0 1.2-2.2l-4.3-7.2V3M6 12.5h8',
  },
  compass: { d: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM12.8 7.2l-1.4 4.2-4.2 1.4 1.4-4.2z' },
  book: {
    d: 'M4 15.5v-11A1.5 1.5 0 0 1 5.5 3H16v11.5H5.5A1.5 1.5 0 0 0 4 16a1.5 1.5 0 0 0 1.5 1.5H16',
  },
  grip: {
    d: 'M7.5 5.5h.01M12.5 5.5h.01M7.5 10h.01M12.5 10h.01M7.5 14.5h.01M12.5 14.5h.01',
    sw: 2.6,
  },
  info: { d: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM10 9v4.5M10 6.5h.01' },
  alert: { d: 'M10 3.5l7.2 12.6H2.8zM10 8.5v3.2M10 14h.01' },
  menu: { d: 'M3.5 6h13M3.5 10h13M3.5 14h13' },
  search: { d: 'M14.5 9a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0zM13 13l3.5 3.5' },
  reset: { d: 'M3.5 10a6.5 6.5 0 1 0 2-4.7M3.5 3.5V7H7' },
  home: { d: 'M3.5 9L10 3.5 16.5 9M5.5 7.5v9h9v-9' },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof ICONS;
export type IconSize = 14 | 16 | 20;

/** Stroke width on the 20 grid, so the rendered line is about 1.6–1.75 px at every size. */
export function iconStroke(name: IconName, size: number): number {
  const def: IconDef = ICONS[name];
  if (def.sw) return def.sw;
  return size >= 20 ? 1.75 : size >= 16 ? 2 : 2.3;
}

/** SVG attributes shared by Icon.astro and Icon.tsx. */
export function iconAttrs(name: IconName, size: number) {
  const def: IconDef = ICONS[name];
  return {
    d: def.d,
    width: size,
    height: size,
    viewBox: '0 0 20 20',
    fill: def.fill ? 'currentColor' : 'none',
    stroke: def.fill ? 'none' : 'currentColor',
    strokeWidth: def.fill ? undefined : iconStroke(name, size),
  };
}

/** Markup for vanilla client scripts (src/client/*); always aria-hidden. */
export function iconSvg(name: IconName, size: IconSize = 16, cls = ''): string {
  const a = iconAttrs(name, size);
  const sw = a.strokeWidth === undefined ? '' : ` stroke-width="${a.strokeWidth}"`;
  return (
    `<svg class="icon${cls ? ` ${cls}` : ''}" width="${size}" height="${size}" viewBox="0 0 20 20"` +
    ` fill="${a.fill}" stroke="${a.stroke}"${sw} stroke-linecap="round" stroke-linejoin="round"` +
    ` aria-hidden="true" focusable="false"><path d="${a.d}"/></svg>`
  );
}
