/**
 * Runtime of the offline file release/dry-powder.html (Phase O, DECISIONS D-47 and D-48).
 *
 * One HTML file, opened over file:// on the work PC (Chrome/Edge) and in the iPad Files app
 * (WebKit). A view that runs no JavaScript shows only the loading text, which says what to do
 * (scripts/build-offline.ts). The Astro build pre-renders every page; the build script packs
 * their main content (gzip + base64) into the file. This runtime:
 * - routes by hash (#/module/05-waterfall/3/, #/gp-atlas/vergleich/?a=kkr&b=eqt,
 *   #/glossar/#term-hurdle), with aliases and the 404 page,
 * - swaps the page content (inside a View Transition where supported, never with reduced motion),
 * - renders the Preact islands of the page (the same components as the website),
 * - calls the idempotent page scripts of src/client after every swap (D-48),
 * - keeps every link inside the file and makes no network request.
 * Optional features are feature-detected: View Transitions, localStorage (progress is simply not
 * kept when storage is blocked), IntersectionObserver, ResizeObserver.
 *
 * Adapted from Forward First, src/offline/main.tsx (Hnd7k02/FX-and-ETD-Learning-File, D-40,
 * D-41): one language, the base path of the website in every link, the header's nav pills, the
 * glossary configuration block, the 404 search form and the module header's inline scripts.
 */
import { gunzipSync, strFromU8 } from 'fflate';
import { h, render, type ComponentType } from 'preact';
import { initTopNav } from '@/client/topnav';
import { initGlossary } from '@/client/glossary';
import { initModulePage } from '@/client/module';
import { initResume } from '@/client/resume';
import { initGlossaryPage } from '@/client/glossary-page';
import { initAboutPage } from '@/client/about-page';
import { hashHref, jumpToId, parseHashRoute } from '@/lib/url';
import {
  NOT_FOUND,
  navKeyOf,
  navKeyOfHref,
  resolveRoute,
  transitionDirection,
} from '@/lib/offline/route';
import { ISLANDS } from 'virtual:dp-islands';

interface PageRec {
  /** <title> */
  t: string;
  /** module family (data-family) */
  f?: string;
  /** 1 = the page sets the `js` class on <html> (Fund-Zeitraffer intro) */
  j?: 1;
  /** main content HTML */
  h: string;
}

interface OfflineData {
  built: string;
  /** version of the offline file and its build date (ISO) */
  version?: { number: number; date: string };
  /** base path of the website's links (rewritten to hash routes) */
  base: string;
  pages: Record<string, PageRec>;
  aliases: Record<string, string>;
  chrome: { top: string; footer: string; glossary: string };
}

declare global {
  interface Window {
    __DP_OFFLINE__?: boolean;
    /** set once the first page is on screen; the start diagnostics waits for it */
    __DP_READY__?: boolean;
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Data                                                                                        */
/* ------------------------------------------------------------------------------------------ */

function loadData(): OfflineData {
  const el = document.getElementById('dp-data');
  if (!el?.textContent) throw new Error('Dry Powder: data block missing');
  const bin = atob(el.textContent.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  // The data block stays in the document: a copy saved with Ctrl+S ("Webpage, Complete") must
  // still contain it.
  return JSON.parse(strFromU8(gunzipSync(bytes))) as OfflineData;
}

/** Replaces the loading text when the file cannot start (e.g. an incomplete copy). */
function startupFailed(err: unknown): never {
  const el = document.getElementById('main');
  if (el) {
    el.innerHTML =
      '<p class="container" style="padding:48px 16px;font-family:system-ui,sans-serif">' +
      'Dry Powder konnte nicht starten. Bitte die Originaldatei dry-powder.html öffnen, ' +
      'keine im Browser gespeicherte Kopie.</p>';
  }
  throw err;
}

/* ------------------------------------------------------------------------------------------ */
/* Islands                                                                                     */
/* ------------------------------------------------------------------------------------------ */

/** Astro's prop serialisation: every value is [type, value] (see astro-island). */
function reviveValue(raw: unknown): unknown {
  if (!Array.isArray(raw)) return raw;
  const [type, value] = raw as [number, unknown];
  switch (type) {
    case 0:
      return reviveObject(value);
    case 1:
      return (value as unknown[]).map(reviveValue);
    case 2:
      return new RegExp(value as string);
    case 3:
      return new Date(value as string);
    case 4:
      return new Map((value as unknown[]).map(reviveValue) as [unknown, unknown][]);
    case 5:
      return new Set((value as unknown[]).map(reviveValue));
    case 6:
      return BigInt(value as string);
    case 7:
      return new URL(value as string);
    case 8:
      return new Uint8Array(value as number[]);
    case 9:
      return new Uint16Array(value as number[]);
    case 10:
      return new Uint32Array(value as number[]);
    case 11:
      return Infinity * (value as number);
    default:
      return undefined;
  }
}

function reviveObject(obj: unknown): unknown {
  if (typeof obj !== 'object' || obj === null) return obj;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) out[k] = reviveValue(v);
  return out;
}

const mounted = new Set<Element>();

function mountIslands(root: ParentNode): void {
  root.querySelectorAll('astro-island').forEach((el) => {
    const name = el.getAttribute('data-dp-island') ?? '';
    const mod = ISLANDS[name];
    const exp = el.getAttribute('component-export') || 'default';
    const Comp = mod?.[exp] as ComponentType<Record<string, unknown>> | undefined;
    if (!Comp) {
      console.warn('Dry Powder: unknown island', name);
      return;
    }
    let props: Record<string, unknown> = {};
    try {
      props = reviveObject(JSON.parse(el.getAttribute('props') || '{}')) as Record<string, unknown>;
    } catch (e) {
      console.warn('Dry Powder: bad island props', e);
    }
    const child = h(Comp, props);
    // Same root id seed as Astro's Preact client, so useId() values stay unique per island.
    const id = Number.parseInt(el.getAttribute('data-preact-island-id') ?? '', 10);
    const mask = [Number.isNaN(id) ? el.getAttribute('uid') : id, 0];
    (child as unknown as { _mask: unknown; __m: unknown })._mask = mask;
    (child as unknown as { _mask: unknown; __m: unknown }).__m = mask;
    render(child, el);
    el.removeAttribute('ssr');
    mounted.add(el);
  });
}

function unmountIslands(): void {
  for (const el of mounted) render(null, el);
  mounted.clear();
}

/* ------------------------------------------------------------------------------------------ */
/* Links                                                                                       */
/* ------------------------------------------------------------------------------------------ */

let base = '/';
const isSitePath = (href: string | null): boolean =>
  !!href && href.startsWith('/') && !href.startsWith('//');

/** Decoded anchor id; a broken percent escape stays as it is. */
function decodeId(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

/**
 * Turns "/Private-Equity-Learning-Tool/glossar/" into "#/glossar/" so links stay in the file.
 * An in-page anchor in the content ("#methodik") becomes the full route ("#/ueber/#methodik"):
 * a copied link, Ctrl-click or a new tab then open the right page (review R10).
 */
function rewriteLink(a: Element): void {
  for (const name of ['href', 'action']) {
    const v = a.getAttribute(name);
    if (v && isSitePath(v)) a.setAttribute(name, hashHref(v, base));
  }
  const href = a.getAttribute('href');
  // external sources open in a new tab: the file, its route and the lab state stay (review I10)
  if (href && /^https?:\/\//.test(href) && a.tagName === 'A' && !a.hasAttribute('target')) {
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
    if (!a.querySelector('.dp-newtab')) {
      const sr = document.createElement('span');
      sr.className = 'sr-only dp-newtab';
      sr.textContent = ' (öffnet in neuem Tab)';
      a.append(sr);
    }
  }
  const route = main?.dataset.route;
  if (
    route &&
    href &&
    href.length > 1 &&
    href.startsWith('#') &&
    !href.startsWith('#/') &&
    href !== '#main' &&
    a.tagName === 'A' &&
    main.contains(a)
  ) {
    a.setAttribute('href', `#${route}${currentQuery ? `?${currentQuery}` : ''}${href}`);
  }
}

function rewriteLinks(root: ParentNode): void {
  root
    .querySelectorAll('a[href^="/"], a[href^="#"], a[href^="http"], form[action^="/"]')
    .forEach(rewriteLink);
}

/* ------------------------------------------------------------------------------------------ */
/* Router                                                                                      */
/* ------------------------------------------------------------------------------------------ */

let data: OfflineData;
try {
  data = loadData();
} catch (err) {
  startupFailed(err);
}
base = data.base;
const main = document.getElementById('main')!;
const top = document.getElementById('dp-top')!;
const bottom = document.getElementById('dp-bottom')!;
const announcer = document.getElementById('dp-announcer');
/** the route being shown (set when a change starts) */
let current = '';
/** query of the route when it was last rendered (a changed query mounts the page again) */
let currentQuery = '';
let first = true;

/*
 * Scroll position per history entry (review R6, R7): kept in history.state, so back, forward and
 * a reload restore it, and a typed hash (an entry without state) opens at the top. Written when
 * a link leaves the page, on pagehide and 400 ms after scrolling stops, never on every scroll
 * event (WebKit throttles replaceState).
 */
interface EntryState {
  dpY?: number;
}
let saveTimer = 0;
function saveY(): void {
  window.clearTimeout(saveTimer);
  try {
    const state = (history.state as EntryState | null) ?? {};
    history.replaceState({ ...state, dpY: Math.round(window.scrollY) }, '');
  } catch {
    /* history not available (sandboxed view): positions are simply not kept */
  }
}
/**
 * Scrolls to a saved position. A smooth scroll to an anchor that is still running (Back right
 * after a jump) is cancelled by the first call but leaves the page a little off; the second call
 * in the next frame lands exactly.
 */
function restoreY(y: number): void {
  window.scrollTo(0, y);
  requestAnimationFrame(() => {
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  });
}
function savedY(): number | undefined {
  const y = (history.state as EntryState | null)?.dpY;
  return typeof y === 'number' ? y : undefined;
}

/** Header, footer and the glossary configuration: once, they are the same on every page. */
/**
 * A copy saved with Ctrl+S («Webpage, Complete») contains what the scripts added to <body>: a
 * second glossary block, the «G» overlay, a popover. Removed, or the copy gets an overlay or a
 * popover that cannot be closed and a search field without its label (review PC R4). In such a
 * copy they come after the main script, so the parser adds them only after the start: check
 * again at DOMContentLoaded.
 */
let ownGlossaryBlock: HTMLElement | null = null;
function removeSavedLeftovers(): void {
  document.querySelectorAll('#glossary-data, dialog.gloss-overlay, .gloss-pop').forEach((el) => {
    if (el !== ownGlossaryBlock) el.remove();
  });
}

function mountChrome(): void {
  removeSavedLeftovers();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', removeSavedLeftovers, { once: true });
  }
  top.innerHTML = data.chrome.top;
  bottom.innerHTML = data.chrome.footer;
  rewriteLinks(top);
  rewriteLinks(bottom);
  const cfg = document.createElement('script');
  cfg.type = 'application/json';
  cfg.id = 'glossary-data';
  ownGlossaryBlock = cfg;
  cfg.textContent = data.chrome.glossary;
  document.body.appendChild(cfg);
}

/** Active pill in the header, as the website renders it per page. */
function markNav(path: string): void {
  const nav = navKeyOf(path);
  top.querySelectorAll<HTMLAnchorElement>('a.nav-pill').forEach((a) => {
    const on = nav !== null && navKeyOfHref(a.getAttribute('href') ?? '') === nav;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

/** About page: «Offline-Datei Version 1 vom 02.12.2026» (template from the page). */
function showVersion(): void {
  const v = data.version;
  if (!v) return;
  const date = v.date.split('-').reverse().join('.');
  main.querySelectorAll<HTMLElement>('[data-dp-version]').forEach((el) => {
    const tpl = el.dataset.template ?? '';
    el.textContent = tpl.replace('{n}', String(v.number)).replace('{date}', date);
    el.hidden = false;
  });
}

/** The module header's inline script on the website: the current step chip in view (phones). */
function centerStepper(): void {
  main.querySelectorAll<HTMLElement>('.stepper').forEach((s) => {
    if (s.scrollWidth <= s.clientWidth + 1) return;
    const c = s.querySelector('[aria-current="step"]');
    if (c?.parentElement) s.scrollLeft = Math.max(0, c.parentElement.offsetLeft - 16);
  });
}

/** The page scripts of src/client; each call ends the previous one (D-48). */
function runPageScripts(): void {
  const scripts: [string, () => void][] = [
    ['topnav', initTopNav],
    ['glossary', initGlossary],
    ['module', initModulePage],
    ['resume', initResume],
    ['glossary-page', initGlossaryPage],
    ['about', initAboutPage],
  ];
  for (const [name, init] of scripts) {
    try {
      init();
    } catch (e) {
      console.error(`Dry Powder: page script ${name} failed`, e);
    }
  }
}

function swap(path: string, page: PageRec): void {
  unmountIslands();
  document.title = page.t;
  for (const el of [document.documentElement, document.body]) {
    if (page.f) el.setAttribute('data-family', page.f);
    else el.removeAttribute('data-family');
  }
  document.documentElement.classList.toggle('js', page.j === 1);
  markNav(path);
  main.innerHTML = page.h;
  main.dataset.route = path;
  rewriteLinks(main);
  showVersion();
  mountIslands(main);
  centerStepper();
}

type VtDoc = Document & {
  startViewTransition?: (arg: (() => void) | { update: () => void; types?: string[] }) => {
    ready?: Promise<void>;
    finished?: Promise<void>;
  };
};

/**
 * Shows the route of the current URL. `traversal`: back/forward (popstate), where the entry's
 * saved scroll position wins over its anchor.
 */
function show(force = false, traversal = false): void {
  const parsed = parseHashRoute(window.location.hash);
  const { path: raw, query } = parsed;
  const anchor = decodeId(parsed.anchor);
  // a plain "#id" while a page is open (typed, or an old copied in-page link): an anchor on the
  // open page, not the home page (review R10)
  if (!raw && anchor && !first) {
    try {
      history.replaceState(
        history.state,
        '',
        `#${current}${currentQuery ? `?${currentQuery}` : ''}#${parsed.anchor}`,
      );
    } catch {
      /* ignore */
    }
    jumpToId(anchor);
    return;
  }
  const path = resolveRoute(raw, data.pages, data.aliases);
  const page = data.pages[path] ?? data.pages[NOT_FOUND]!;
  // same page and same query: only the scroll position or the anchor; a new query (typed into the
  // address bar, a link through the hash fallback) mounts the page again, so islands and scripts
  // read it
  const sameRoute = path === current && query === currentQuery;
  if (sameRoute && !first && !force) {
    const y = traversal ? savedY() : undefined;
    if (y !== undefined) restoreY(y);
    else if (anchor) jumpToId(anchor);
    else if (traversal) restoreY(0);
    return;
  }
  const prev = current;
  current = path;
  currentQuery = query;

  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const doc = document as VtDoc;
  const wasFirst = first;
  first = false;
  const run = () => {
    swap(path, page);
    runPageScripts();
    // scroll: the entry's saved position (back/forward, reload), else the anchor (which also
    // takes the focus), else the top
    const y = traversal || wasFirst ? savedY() : undefined;
    const jumped = y === undefined && !!anchor && jumpToId(anchor, false);
    if (!jumped) restoreY(y ?? 0);
    if (wasFirst) window.__DP_READY__ = true;
    else {
      if (!jumped) main.focus({ preventScroll: true });
      if (announcer) announcer.textContent = page.t;
    }
  };
  if (!wasFirst && prev && !reduce && typeof doc.startViewTransition === 'function') {
    // Like the website: a module header scrolled out of view fades with the page instead of
    // flying down into place (data-vt-far), and sections slide in their direction.
    const head = document.querySelector('.mod-head');
    const far = !head || head.getBoundingClientRect().bottom < 0;
    document.documentElement.toggleAttribute('data-vt-far', far);
    const dir = transitionDirection(prev, path);
    const done = () => document.documentElement.removeAttribute('data-vt-far');
    try {
      let vt: ReturnType<NonNullable<VtDoc['startViewTransition']>>;
      try {
        vt = doc.startViewTransition({ update: run, types: dir ? [dir] : [] });
      } catch {
        vt = doc.startViewTransition(run);
      }
      // A skipped transition (e.g. a second tap before the first one ends) rejects these
      // promises; the page itself has been swapped either way.
      vt.ready?.catch(() => {});
      if (vt.finished) vt.finished.then(done, done);
      else done();
    } catch {
      done();
      run();
    }
  } else {
    run();
  }
}

/**
 * Goes to a route inside the file. history.pushState changes only the fragment and starts no
 * navigation, so it also works in embedded web views that refuse link navigations (the iPad
 * Files app preview). Fallback: set the hash and let 'hashchange' do the rest.
 */
function navigate(route: string): void {
  const target = `#${route}`;
  const next = parseHashRoute(target);
  const now = parseHashRoute(window.location.hash);
  const resolved = resolveRoute(next.path, data.pages, data.aliases);
  if (resolved === current && next.query === now.query) {
    // Link to the page that is already open with the same query: no remount, so an island keeps
    // its state. An anchor gets its own history entry, as on the website, so Back returns to the
    // position before the jump; a link to the page itself adds nothing.
    if (next.anchor) {
      saveY();
      try {
        history.pushState(null, '', target);
      } catch {
        /* ignore: the jump still happens */
      }
      jumpToId(decodeId(next.anchor));
    }
    return;
  }
  // The page that is left keeps its position in its history entry (R7).
  saveY();
  // Same page with another query (e.g. the glossary search from the «G» overlay on the glossary
  // page, or a link without the query that is in the URL): mount again and replace the entry.
  const force = resolved === current;
  try {
    if (force) history.replaceState(null, '', target);
    else history.pushState(null, '', target);
  } catch {
    window.location.hash = target;
    return;
  }
  show(force);
}

/* ------------------------------------------------------------------------------------------ */
/* Global listeners                                                                            */
/* ------------------------------------------------------------------------------------------ */

// On window, not document: the page scripts' document listeners (glossary popover) run first
// and can claim a click with preventDefault().
window.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    return;
  }
  const a = (e.target as Element | null)?.closest?.('a');
  if (!a || (a.target && a.target !== '_self')) return;
  const href = a.getAttribute('href');
  if (!href) return;
  if (isSitePath(href)) {
    e.preventDefault();
    navigate(hashHref(href, base).slice(1));
    return;
  }
  if (href.startsWith('#/')) {
    e.preventDefault();
    navigate(href.slice(1));
    return;
  }
  if (href.startsWith('#')) {
    // in-page anchor (skip link, glossary letters, table of contents): keep the route
    e.preventDefault();
    const id = decodeURIComponent(href.slice(1));
    if (id === 'main') {
      main.focus();
      return;
    }
    jumpToId(id);
  }
});

// Forms that point at a page of the site (the glossary search on the 404 page): the query
// goes into the hash route. The CSP blocks every real form submission (form-action 'none').
window.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement | null;
  const action = form?.getAttribute('action') ?? '';
  if (!form || !(action.startsWith('#/') || isSitePath(action))) return;
  e.preventDefault();
  const params = new URLSearchParams();
  new FormData(form).forEach((v, k) => {
    if (typeof v === 'string' && v.trim()) params.set(k, v.trim());
  });
  const path = parseHashRoute(action.startsWith('#') ? action : hashHref(action, base)).path;
  const qs = params.toString();
  navigate(`${path}${qs ? `?${qs}` : ''}`);
});

// Back/forward after pushState fires 'popstate'; typed or programmatic hash changes fire
// 'hashchange' (and popstate, with an empty state). show() ignores the second call for the same
// route. A position save still pending from the page that is left must not land in the entry
// that is arriving.
window.addEventListener('popstate', () => {
  window.clearTimeout(saveTimer);
  show(false, true);
});
window.addEventListener('hashchange', () => show());
window.addEventListener('pagehide', saveY);
window.addEventListener(
  'scroll',
  () => {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveY, 400);
  },
  { passive: true },
);
// src/lib/url.ts writeQuery() changed the query of the open page (glossary search, atlas
// comparison) without a navigation: the shown page and the URL agree again (review R8).
window.addEventListener('dp:query', () => {
  currentQuery = parseHashRoute(window.location.hash).query;
});

// Links created later by islands or page scripts are rewritten as well.
new MutationObserver((records) => {
  for (const r of records) {
    if (r.type === 'attributes' && r.target instanceof Element) {
      rewriteLink(r.target);
    } else {
      r.addedNodes.forEach((n) => {
        if (n instanceof HTMLAnchorElement || n instanceof HTMLFormElement) rewriteLink(n);
        if (n instanceof Element) rewriteLinks(n);
      });
    }
  }
}).observe(document.body, {
  subtree: true,
  childList: true,
  attributes: true,
  attributeFilter: ['href', 'action'],
});

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
mountChrome();
show();
