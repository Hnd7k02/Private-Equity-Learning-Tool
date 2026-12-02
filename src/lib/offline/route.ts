/**
 * Pure routing logic of the offline file (Phase O, DECISIONS D-48), used by the router in
 * src/offline/main.tsx and tested with Vitest. Paths are site paths without the base path
 * ("/module/05-waterfall/3/").
 *
 * Adapted from Forward First, src/offline/main.tsx (`resolve`, `navKeyOf`; Hnd7k02/
 * FX-and-ETD-Learning-File, D-40), reduced to one language.
 */

/** Main navigation items of the header (TopNav.astro). */
export type NavKey = 'path' | 'labs' | 'atlas' | 'glossary' | null;

export const NOT_FOUND = '/404/';
export const HOME = '/';

/** The page shown for a route: the page itself, its alias target or the 404 page. */
export function resolveRoute(
  path: string,
  pages: Readonly<Record<string, unknown>>,
  aliases: Readonly<Record<string, string>>,
): string {
  if (!path) return HOME;
  const p = path.endsWith('/') ? path : `${path}/`;
  if (pages[p]) return p;
  const alias = aliases[p];
  if (alias && pages[alias]) return alias;
  return NOT_FOUND;
}

/** Which navigation item a page belongs to (the same mapping as the website's pages). */
export function navKeyOf(path: string): NavKey {
  if (path === '/' || path.startsWith('/module/')) return 'path';
  if (path.startsWith('/labore/')) return 'labs';
  if (path.startsWith('/gp-atlas/')) return 'atlas';
  if (path.startsWith('/glossar/')) return 'glossary';
  return null;
}

/** Which navigation item a header link stands for, from its (hash) href. */
export function navKeyOfHref(href: string): NavKey {
  const h = href.replace(/^#/, '');
  if (h === '/' || h === '') return 'path';
  if (h === '/labore/') return 'labs';
  if (h === '/gp-atlas/') return 'atlas';
  if (h === '/glossar/') return 'glossary';
  return null;
}

/**
 * Order of a module page for the direction of the view transition between sections
 * (module 05, section 3 → 53; quiz → 55); null for other pages. Same rule as the inline
 * script of ModuleHeader.astro on the website.
 */
export function stepOrder(path: string): number | null {
  const m = /^\/module\/(\d\d)[^/]*\/(\d|quiz)\/$/.exec(path);
  if (!m) return null;
  return Number(m[1]) * 10 + (m[2] === 'quiz' ? 5 : Number(m[2]));
}

/** 'forward', 'back' or null (no module-to-module change). */
export function transitionDirection(from: string, to: string): 'forward' | 'back' | null {
  const a = stepOrder(from);
  const b = stepOrder(to);
  if (a === null || b === null || a === b) return null;
  return b > a ? 'forward' : 'back';
}
