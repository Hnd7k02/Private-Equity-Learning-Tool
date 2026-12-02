/**
 * Glossary page: live search (also from ?q=), category filter, empty state; a deep link
 * (#term-…) opens its entry; the sticky bar reports its height (scroll padding) and a shadow
 * once it sticks; the A–Z strip marks the letter you are reading (scroll-spy). Without
 * JavaScript the complete A–Z list is shown, entries collapsed to term and definition.
 */
import { matchesTokens, searchText, searchTokens } from '@/lib/glossary';

function openTarget(): void {
  const id = decodeURIComponent(location.hash.slice(1));
  const el = id ? document.getElementById(id) : null;
  if (el instanceof HTMLDetailsElement && el.matches('[data-term]')) el.open = true;
}

/** The bar height joins the page's scroll padding, so anchors and focus land below it. */
function followBar(bar: HTMLElement): void {
  const root = document.documentElement;
  const apply = () =>
    root.style.setProperty(
      '--dp-sticky-extra',
      `${Math.ceil(bar.getBoundingClientRect().height)}px`,
    );
  apply();
  if (typeof ResizeObserver === 'function') new ResizeObserver(apply).observe(bar);
}

/** Shadow once the bar sticks: a 1 px sentinel right above it falls behind the bar. */
function stuckShadow(bar: HTMLElement): void {
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.style.cssText = 'height:1px;margin-bottom:-1px';
  bar.before(sentinel);
  let ticking = false;
  const check = () => {
    ticking = false;
    const stuck = sentinel.getBoundingClientRect().top < bar.getBoundingClientRect().top - 1;
    bar.toggleAttribute('data-stuck', stuck);
  };
  addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(check);
    },
    { passive: true },
  );
  check();
}

/** Scroll-spy: the letter whose group crosses the line under the bar is current. */
function letterSpy(root: HTMLElement, groups: HTMLElement[]): void {
  const strip = root.querySelector<HTMLElement>('[data-gl-az]');
  if (!strip || typeof IntersectionObserver !== 'function') return;
  const links = new Map(
    [...strip.querySelectorAll<HTMLAnchorElement>('a[data-letter]')].map((a) => [
      a.dataset.letter!,
      a,
    ]),
  );
  const visible = new Set<string>();
  let current = '';
  const mark = () => {
    const first = groups.find((g) => visible.has(g.id) && !g.hidden);
    const id = first?.id ?? '';
    if (id === current) return;
    current = id;
    for (const [k, a] of links) {
      if (k === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    const a = links.get(id);
    if (a && strip.scrollWidth > strip.clientWidth) {
      // keep the current letter in view inside the strip, without moving the page
      const left = a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2;
      strip.scrollLeft = Math.max(0, left);
    }
  };
  let io: IntersectionObserver | null = null;
  const watch = () => {
    io?.disconnect();
    visible.clear();
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    io = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        mark();
      },
      { rootMargin: `-${Math.round(pad)}px 0px -55% 0px` },
    );
    groups.forEach((g) => io!.observe(g));
  };
  watch();
  let t = 0;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = window.setTimeout(watch, 200);
  });
}

export function initGlossaryPage(): void {
  const root = document.querySelector<HTMLElement>('[data-glossary-page]');
  if (!root) return;
  const input = root.querySelector<HTMLInputElement>('#glossary-q');
  const items = [...root.querySelectorAll<HTMLElement>('[data-term]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-letter-group]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-cat-filter]')];
  const letters = [...root.querySelectorAll<HTMLAnchorElement>('a[data-letter]')];
  const empty = root.querySelector<HTMLElement>('[data-empty]');
  const status = root.querySelector<HTMLElement>('[data-count]');
  const bar = root.querySelector<HTMLElement>('[data-gl-bar]');
  let cat = '';

  /** Folded search text per entry, built on the first search from the parts marked data-s. */
  let index: Map<HTMLElement, string> | null = null;
  const haystack = (el: HTMLElement) => {
    index ??= new Map(
      items.map((it) => [
        it,
        searchText([...it.querySelectorAll('[data-s]')].map((n) => n.textContent?.trim())),
      ]),
    );
    return index.get(el) ?? '';
  };

  const apply = () => {
    const tokens = searchTokens(input?.value ?? '');
    let shown = 0;
    for (const el of items) {
      const ok =
        (!tokens.length || matchesTokens(haystack(el), tokens)) && (!cat || el.dataset.cat === cat);
      el.hidden = !ok;
      if (ok) shown++;
    }
    for (const g of groups) g.hidden = !g.querySelector('[data-term]:not([hidden])');
    for (const a of letters) a.hidden = !!document.getElementById(a.dataset.letter ?? '')?.hidden;
    if (empty) empty.hidden = shown > 0;
    if (status) {
      const count = (status.dataset.template ?? '{n}').replace('{n}', String(shown));
      const filter = cat ? (status.dataset.filterTemplate ?? '{cat}').replace('{cat}', cat) : '';
      status.textContent = filter ? `${count} · ${filter}` : count;
    }
    const url = new URL(location.href);
    const q = input?.value.trim() ?? '';
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    history.replaceState(history.state, '', url);
  };

  const q = new URL(location.href).searchParams.get('q');
  if (q && input) input.value = q;
  input?.addEventListener('input', apply);
  for (const c of chips) {
    c.addEventListener('click', () => {
      cat = c.dataset.catFilter ?? '';
      for (const x of chips) x.setAttribute('aria-pressed', String(x === c));
      apply();
    });
  }
  if (q) apply();

  openTarget();
  addEventListener('hashchange', openTarget);
  if (bar) {
    followBar(bar);
    stuckShadow(bar);
  }
  letterSpy(root, groups);
}
