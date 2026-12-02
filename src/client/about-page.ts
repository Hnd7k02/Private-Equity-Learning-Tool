/**
 * About page (/ueber/): shortcut setting, deep links into closed source groups, the table of
 * contents with scroll-spy (a rail from 1100 px, a sticky pill strip below), and the progress
 * grid filled from the browser's storage. Without JavaScript the page reads top to bottom with
 * an empty grid; without storage a note says that progress is not kept.
 */
import { PREFS_KEY, shortcutsEnabled } from '@/client/glossary';
import {
  isQuizPassed,
  isSectionDone,
  loadProgress,
  onProgress,
  type Progress,
} from '@/lib/progress';
import { scope, type Scope } from '@/lib/lifecycle';
import { readAnchor } from '@/lib/url';

function shortcutToggle({ signal }: Scope): void {
  const toggle = document.querySelector<HTMLInputElement>('[data-shortcut-toggle]');
  if (!toggle) return;
  toggle.checked = shortcutsEnabled();
  toggle.addEventListener(
    'change',
    () => {
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify({ shortcuts: toggle.checked }));
      } catch {
        /* storage blocked: the shortcut stays on */
      }
    },
    { signal },
  );
}

/** A link to #src-… opens the group the source is in (and scrolls to it). */
function openTarget(): void {
  const id = readAnchor();
  const el = id ? document.getElementById(id) : null;
  const d = el?.closest('details');
  if (el && d && !d.open) {
    d.open = true;
    el.scrollIntoView();
  }
}

function storageWorks(): boolean {
  try {
    const k = '__dp-probe__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

function progressGrid(sc: Scope): void {
  const grid = document.querySelector<HTMLElement>('[data-progress-grid]');
  if (!grid) return;
  const sum = grid.querySelector<HTMLElement>('[data-progress-sum]');
  const cells = [...grid.querySelectorAll<HTMLElement>('td[data-unit]')];
  const render = (p: Progress) => {
    let done = 0;
    for (const td of cells) {
      const [slug = '', unit = ''] = (td.dataset.unit ?? '').split('/');
      const ok =
        unit === 'quiz'
          ? isQuizPassed(p, slug)
          : isSectionDone(p, slug, unit as '1' | '2' | '3' | '4');
      if (ok) done++;
      td.toggleAttribute('data-done', ok);
      const text = td.querySelector('[data-unit-text]');
      if (text) text.textContent = (ok ? sum?.dataset.done : sum?.dataset.open) ?? '';
    }
    if (sum)
      sum.textContent = (sum.dataset.template ?? '')
        .replace('{done}', String(done))
        .replace('{total}', String(cells.length));
  };
  render(loadProgress());
  sc.cleanup(onProgress(render));
  if (!storageWorks()) {
    const note = document.querySelector<HTMLElement>('[data-storage-off]');
    if (note) note.hidden = false;
  }
}

/** Sticky table of contents: the strip's height joins the scroll padding; scroll-spy marks
 *  the section you are reading with aria-current. */
function toc(sc: Scope): void {
  const nav = document.querySelector<HTMLElement>('[data-about-toc]');
  if (!nav) return;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[data-toc]')];
  const sections = links
    .map((a) => document.getElementById(a.dataset.toc ?? ''))
    .filter((s): s is HTMLElement => !!s);
  const strip = matchMedia('(max-width: 1099px)');
  const root = document.documentElement;
  const measure = () =>
    root.style.setProperty(
      '--dp-sticky-extra',
      strip.matches ? `${Math.ceil(nav.getBoundingClientRect().height)}px` : '0px',
    );
  measure();
  strip.addEventListener?.('change', measure, { signal: sc.signal });
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    sc.cleanup(() => ro.disconnect());
  }
  sc.cleanup(() => root.style.removeProperty('--dp-sticky-extra'));

  if (typeof IntersectionObserver !== 'function') return;
  const visible = new Set<string>();
  let current = '';
  const mark = () => {
    // before the first section reaches the reading line, the first entry is current
    const id = sections.find((s) => visible.has(s.id))?.id ?? (current || sections[0]?.id || '');
    if (id === current) return;
    current = id;
    for (const a of links) {
      if (a.dataset.toc === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    const a = links.find((l) => l.dataset.toc === id);
    const list = a?.closest('ol');
    if (a && list && strip.matches && list.scrollWidth > list.clientWidth) {
      list.scrollLeft = Math.max(0, a.offsetLeft - 16);
    }
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target.id);
        else visible.delete(e.target.id);
      }
      mark();
    },
    { rootMargin: '-30% 0px -60% 0px' },
  );
  sections.forEach((s) => io.observe(s));
  sc.cleanup(() => io.disconnect());
}

/** Idempotent (D-48): each call first ends the listeners and observers of the previous one. */
export function initAboutPage(): void {
  const sc = scope('about');
  shortcutToggle(sc);
  openTarget();
  addEventListener('hashchange', openTarget, { signal: sc.signal });
  progressGrid(sc);
  toc(sc);
}
