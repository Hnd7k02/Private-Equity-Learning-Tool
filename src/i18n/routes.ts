/**
 * Route helpers. Every internal link goes through these functions so the GitHub Pages base path
 * (`/Private-Equity-Learning-Tool/`) is added in one place. V1 builds German only; English paths
 * are prepared under /en/ (DECISIONS D-09).
 */
import type { Lang } from './types';
import { isHashRouted } from '@/lib/url';

/** Section keys of a module page: four content sections plus the quiz. */
export const SECTION_KEYS = ['1', '2', '3', '4', 'quiz'] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

/** Base path from Astro (always ends with "/"). */
export const BASE: string = (() => {
  const b = (import.meta.env?.BASE_URL as string | undefined) ?? '/';
  return b.endsWith('/') ? b : `${b}/`;
})();

/**
 * Prefixes a site path ("/glossar/") with the base path. In the offline file (hash routing,
 * D-48) the same call gives the hash route ("#/glossar/"), so links built at runtime by islands
 * and page scripts stay inside the file.
 */
export function withBase(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return isHashRouted() ? `#/${clean}` : `${BASE}${clean}`;
}

/** Removes the base path from a pathname (for comparisons and the language switch). */
export function stripBase(pathname: string): string {
  if (BASE !== '/' && pathname.startsWith(BASE)) return `/${pathname.slice(BASE.length)}`;
  if (`${pathname}/` === BASE) return '/';
  return pathname;
}

const prefix = (lang: Lang) => (lang === 'en' ? '/en' : '');

export const homePath = (lang: Lang = 'de') => withBase(`${prefix(lang)}/`);
export const modulePath = (slug: string, section: SectionKey = '1', lang: Lang = 'de') =>
  withBase(`${prefix(lang)}/module/${slug}/${section}/`);
export const labsPath = (lang: Lang = 'de') => withBase(lang === 'en' ? '/en/labs/' : '/labore/');
export const labPath = (lab: string, lang: Lang = 'de') =>
  withBase(lang === 'en' ? `/en/labs/${lab}/` : `/labore/${lab}/`);
export const atlasPath = (sub = '', lang: Lang = 'de') =>
  withBase(`${prefix(lang)}/gp-atlas/${sub ? `${sub.replace(/^\/|\/$/g, '')}/` : ''}`);
export const glossaryPath = (lang: Lang = 'de', q?: string) =>
  withBase(lang === 'en' ? '/en/glossary/' : '/glossar/') +
  (q ? `?q=${encodeURIComponent(q)}` : '');
export const aboutPath = (lang: Lang = 'de', hash = '') =>
  withBase(lang === 'en' ? '/en/about/' : '/ueber/') + (hash ? `#${hash}` : '');

/** Language of a pathname (without base). */
export function langFromPath(pathname: string): Lang {
  const p = stripBase(pathname);
  return p === '/en' || p.startsWith('/en/') ? 'en' : 'de';
}
