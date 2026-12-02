/**
 * URL helpers that work in both delivery modes (Phase O, DECISIONS D-48):
 * - website (GitHub Pages): real paths under the base path with ?query and #anchor,
 * - offline file (release/dry-powder.html over file://): hash routes "#/path/?query#anchor".
 * Islands and page scripts use these instead of touching location.search / location.hash.
 *
 * Adapted from Forward First, src/lib/url.ts (Hnd7k02/FX-and-ETD-Learning-File, D-40): flag
 * `__DP_OFFLINE__`, plus the base-path rewrite for links (`hashHref`) and opening a closed
 * <details> around an anchor target.
 */

/** True when the page runs as the single offline file with hash routing. */
export function isHashRouted(): boolean {
  if (typeof window === 'undefined') return false;
  return (window as unknown as { __DP_OFFLINE__?: boolean }).__DP_OFFLINE__ === true;
}

export interface HashRoute {
  /** "/module/04-buyout-lbo/2/" (always with a trailing slash), "" for no route */
  path: string;
  /** query without "?" */
  query: string;
  /** anchor id without "#" */
  anchor: string;
}

/** Splits a hash route "#/path/?a=1#anchor" into its parts; "#id" is a plain anchor. */
export function parseHashRoute(hash: string): HashRoute {
  let h = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!h.startsWith('/')) return { path: '', query: '', anchor: h };
  let anchor = '';
  const a = h.indexOf('#');
  if (a >= 0) {
    anchor = h.slice(a + 1);
    h = h.slice(0, a);
  }
  let query = '';
  const q = h.indexOf('?');
  if (q >= 0) {
    query = h.slice(q + 1);
    h = h.slice(0, q);
  }
  const path = h.endsWith('/') ? h : `${h}/`;
  return { path, query, anchor };
}

/** Builds "#/path/?query#anchor" from its parts. */
export function formatHashRoute({ path, query, anchor }: HashRoute): string {
  return `#${path || '/'}${query ? `?${query}` : ''}${anchor ? `#${anchor}` : ''}`;
}

/**
 * Turns a site link into a hash route inside the file: "/Private-Equity-Learning-Tool/glossar/?q=x"
 * and "/glossar/?q=x" both become "#/glossar/?q=x". Anything else (an in-page anchor "#id", a
 * hash route, an external or protocol-relative URL, mailto:) comes back unchanged.
 */
export function hashHref(href: string, base: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const b = base.endsWith('/') ? base : `${base}/`;
  if (b !== '/' && (href === b.slice(0, -1) || href.startsWith(b))) {
    return `#/${href.slice(b.length)}`;
  }
  return `#${href}`;
}

/** Query parameters of the current page (search params, or the query part of the hash route). */
export function readQuery(): URLSearchParams {
  if (typeof window === 'undefined') return new URLSearchParams();
  if (isHashRouted()) return new URLSearchParams(parseHashRoute(window.location.hash).query);
  return new URLSearchParams(window.location.search);
}

/** Anchor of the current page without "#" (decoded); "" if none. */
export function readAnchor(): string {
  if (typeof window === 'undefined') return '';
  const raw = isHashRouted()
    ? parseHashRoute(window.location.hash).anchor
    : window.location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Replaces the query of the current page without navigation or a history entry. */
export function writeQuery(params: URLSearchParams): void {
  if (typeof window === 'undefined') return;
  const qs = params.toString();
  try {
    if (isHashRouted()) {
      const { path, anchor } = parseHashRoute(window.location.hash);
      window.history.replaceState(
        window.history.state,
        '',
        formatHashRoute({ path, query: qs, anchor }),
      );
      // the router of the offline file keeps its idea of the shown query in step
      if (typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event('dp:query'));
      return;
    }
    const url = new URL(window.location.href);
    url.search = qs;
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  } catch {
    /* history may be unavailable (sandboxed frames) */
  }
}

/** Opens a closed <details> that is the target or contains it (glossary entry, source group). */
export function openDetailsAround(el: Element): void {
  if (el instanceof HTMLDetailsElement && !el.open) el.open = true;
  const d = el.parentElement?.closest('details');
  if (d && !d.open) d.open = true;
}

/** Scrolls to an element id on the current page without changing the route. */
export function scrollToId(id: string, smooth = true): boolean {
  if (typeof document === 'undefined' || !id) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  openDetailsAround(el);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: smooth && !reduce ? 'smooth' : 'auto', block: 'start' });
  if (!isHashRouted()) {
    try {
      window.history.replaceState(window.history.state, '', `#${id}`);
    } catch {
      /* ignore */
    }
  }
  return true;
}

/**
 * Jumps to an in-page target like a followed fragment link: scrolls to it, marks it with
 * `data-target` (stands in for :target, which a hash route cannot set) and moves keyboard focus
 * there, so the next Tab continues at the target (WCAG 2.4.3). Returns false if the id is absent.
 */
export function jumpToId(id: string, smooth = true): boolean {
  if (!scrollToId(id, smooth)) return false;
  const el = document.getElementById(id)!;
  document.querySelectorAll('[data-target]').forEach((t) => t.removeAttribute('data-target'));
  el.setAttribute('data-target', '');
  if (!el.hasAttribute('tabindex') && !el.matches('a[href], button, input, select, textarea')) {
    el.setAttribute('tabindex', '-1');
    el.setAttribute('data-jump-focus', '');
  }
  el.focus({ preventScroll: true });
  return true;
}
