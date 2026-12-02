/**
 * Glossary on every page (§5, §11):
 * - links the first mention of each term per module section (.prose[data-gloss-scope]) with
 *   the regexes from src/data/glossary.ts (progressive enhancement: the text is complete without);
 * - opens a popover on click/tap (Esc, click outside or the close button close it; focus
 *   returns). Up to 640 px it is a bottom sheet that never covers the tapped line;
 * - «G» opens the glossary search overlay, «Esc» closes it.
 * The entries come from a JS module (src/data/glossary.ts), bundled once and cached across
 * pages, instead of a 75 KB JSON block in every HTML page. The small JSON block
 * #glossary-data rendered by GlossaryOverlay.astro carries the link target and the UI labels.
 */
import { GLOSSARY } from '@/data/glossary';
import type { GlossaryEntry } from '@/data/glossary-types';
import { compileTerms, linkSegments, type CompiledTerm } from '@/lib/glosslink';
import { fold, searchText, searchTokens, matchesTokens } from '@/lib/glossary';
import { iconSvg } from '@/components/ui/icons';
import { scope } from '@/lib/lifecycle';
import { popoverTop } from '@/lib/popover';

type Entry = Pick<
  GlossaryEntry,
  'id' | 'term' | 'en' | 'def' | 'ex' | 'cat' | 're' | 'cs' | 'prio'
>;

const entries: readonly Entry[] = GLOSSARY;
const byId = new Map(entries.map((e) => [e.id, e]));
let glossaryHref = '';
let labels: Record<string, string> = {};

function load(): boolean {
  const el = document.getElementById('glossary-data');
  if (!el?.textContent) return false;
  try {
    const data = JSON.parse(el.textContent) as { href: string; labels: Record<string, string> };
    glossaryHref = data.href;
    labels = data.labels;
    return true;
  } catch {
    return false;
  }
}

/**
 * Never link inside these. `astro-island` matters: islands hydrate after this script ran and
 * Preact replaces their server HTML, so a link set there would vanish while its term stays
 * «used» and the prose would lose it.
 */
const SKIP =
  'a, button, code, pre, h1, h2, h3, h4, summary, svg, astro-island, .num, .fact, .formula, .lab-shell, [data-figure], [data-no-gloss], .qz';

let compiled: CompiledTerm[] | null = null;

function linkScope(scope: HTMLElement): void {
  // once per section: a second pass would link the next mention of every term (D-48)
  if (scope.dataset.glossLinked === 'true') return;
  scope.dataset.glossLinked = 'true';
  compiled ??= compileTerms(entries as GlossaryEntry[]);
  const used = new Set<string>();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest(SKIP) || !n.nodeValue?.trim()
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
  // Only the terms that occur in the section at all: one pass per term over the whole text
  // instead of one per term and text node (the long task on module pages). Joined with a line
  // break, so lookarounds at node edges see what they would see at the end of a node.
  const all = nodes.map((n) => n.nodeValue ?? '').join('\n');
  const terms = compiled.filter((t) => {
    t.re.lastIndex = 0;
    return t.re.test(all);
  });
  if (!terms.length) return;
  for (const node of nodes) {
    const segs = linkSegments(node.nodeValue ?? '', terms, used);
    if (segs.length === 1 && !segs[0]!.id) continue;
    const frag = document.createDocumentFragment();
    for (const s of segs) {
      if (!s.id) frag.append(s.text);
      else {
        const a = document.createElement('a');
        a.className = 'gloss';
        a.href = `${glossaryHref}#term-${s.id}`;
        a.dataset.gloss = s.id;
        a.textContent = s.text;
        frag.append(a);
      }
    }
    node.replaceWith(frag);
  }
}

/* ---------- Popover (bottom sheet up to 640 px) ---------- */
let pop: HTMLElement | null = null;
let opener: HTMLElement | null = null;
const sheetQuery = '(max-width: 640px)';

function closePopover(returnFocus = true): void {
  if (!pop) return;
  pop.remove();
  pop = null;
  if (returnFocus) opener?.focus();
  opener = null;
}

/** Swipe down on the sheet closes it (the content itself scrolls when it is long). */
function swipeToClose(sheet: HTMLElement): void {
  let y0 = 0;
  let dy = 0;
  let active = false;
  sheet.addEventListener(
    'touchstart',
    (ev) => {
      active = sheet.scrollTop <= 0;
      y0 = ev.touches[0]?.clientY ?? 0;
      dy = 0;
    },
    { passive: true },
  );
  sheet.addEventListener(
    'touchmove',
    (ev) => {
      if (!active) return;
      dy = Math.max(0, (ev.touches[0]?.clientY ?? 0) - y0);
      sheet.style.transform = dy ? `translateY(${dy}px)` : '';
    },
    { passive: true },
  );
  sheet.addEventListener('touchend', () => {
    if (!active) return;
    active = false;
    if (dy > 72) closePopover();
    else sheet.style.transform = '';
  });
}

function openPopover(a: HTMLElement, id: string): void {
  const e = byId.get(id);
  if (!e) return;
  closePopover(false);
  opener = a;
  const sheet = matchMedia(sheetQuery).matches;
  pop = document.createElement('div');
  pop.className = sheet ? 'gloss-pop gloss-pop--sheet' : 'gloss-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-labelledby', 'gloss-pop-title');
  const head = document.createElement('div');
  head.className = 'gloss-pop-head';
  const title = document.createElement('strong');
  title.id = 'gloss-pop-title';
  title.textContent = e.term;
  const tag = document.createElement('span');
  tag.className = 'gloss-pop-tag';
  tag.textContent = labels.tag ?? 'Glossar';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'gloss-pop-close';
  close.setAttribute('aria-label', labels.close ?? 'Schliessen');
  close.innerHTML = iconSvg('close', 16);
  close.addEventListener('click', () => closePopover());
  head.append(title, tag, close);
  const def = document.createElement('p');
  def.textContent = e.def;
  pop.append(head, def);
  if (e.ex) {
    const ex = document.createElement('p');
    ex.className = 'gloss-pop-ex';
    ex.textContent = e.ex;
    pop.append(ex);
  }
  const more = document.createElement('a');
  more.href = `${glossaryHref}#term-${e.id}`;
  more.className = 'gloss-pop-more';
  more.innerHTML = iconSvg('book', 14);
  more.append(labels.more ?? 'Im Glossar');
  pop.append(more);
  if (sheet) {
    const handle = document.createElement('span');
    handle.className = 'gloss-pop-handle';
    handle.setAttribute('aria-hidden', 'true');
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'btn btn-light gloss-pop-done';
    done.textContent = labels.close ?? 'Schliessen';
    done.addEventListener('click', () => closePopover());
    pop.prepend(handle);
    pop.append(done);
    swipeToClose(pop);
  }
  document.body.append(pop);
  if (sheet) {
    // keep the tapped line visible above the sheet
    const top = window.innerHeight - pop.getBoundingClientRect().height - 16;
    const r = a.getBoundingClientRect();
    if (r.bottom > top) window.scrollBy({ top: r.bottom - top, behavior: 'instant' });
  } else {
    const r = a.getBoundingClientRect();
    const w = Math.min(380, window.innerWidth - 32);
    pop.style.width = `${w}px`;
    const left = Math.max(
      16,
      Math.min(window.scrollX + r.left, window.scrollX + window.innerWidth - w - 16),
    );
    pop.style.left = `${left}px`;
    // below the term when it fits, else above it, else on screen (review I3)
    const y = popoverTop(r, pop.getBoundingClientRect().height, window.innerHeight);
    pop.style.top = `${window.scrollY + y}px`;
    pop.dataset.side = y < r.top ? 'above' : 'below';
  }
  close.focus();
}

/* ---------- Search overlay («G») ---------- */
let overlay: HTMLDialogElement | null = null;

function renderResults(list: HTMLElement, q: string): void {
  const tokens = searchTokens(q);
  const hits = entries
    .filter((e) => matchesTokens(searchText([e.term, e.en, e.def]), tokens))
    .sort((a, b) => {
      const fa = fold(a.term).startsWith(tokens[0] ?? '') ? 0 : 1;
      const fb = fold(b.term).startsWith(tokens[0] ?? '') ? 0 : 1;
      return fa - fb || a.term.localeCompare(b.term, 'de-CH');
    })
    .slice(0, 12);
  if (!hits.length && tokens.length) {
    // empty state: say so and offer the full glossary with the same query
    const li = document.createElement('li');
    li.className = 'gloss-overlay-empty';
    const p = document.createElement('p');
    p.textContent = labels.none ?? '';
    const a = document.createElement('a');
    a.href = `${glossaryHref}?q=${encodeURIComponent(q.trim())}`;
    a.className = 'gloss-overlay-all';
    a.textContent = labels.all ?? '';
    li.append(p, a);
    list.replaceChildren(li);
  } else {
    list.replaceChildren(
      ...hits.map((e) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `${glossaryHref}#term-${e.id}`;
        const t = document.createElement('strong');
        t.textContent = e.term;
        const d = document.createElement('span');
        d.textContent = e.def;
        a.append(t, d);
        li.append(a);
        return li;
      }),
    );
  }
  const status = overlay?.querySelector('[data-gloss-status]');
  if (status) status.textContent = (labels.hits ?? '{n}').replace('{n}', String(hits.length));
}

function openOverlay(): void {
  if (!overlay) {
    overlay = document.createElement('dialog');
    overlay.className = 'gloss-overlay';
    overlay.setAttribute('aria-label', labels.search ?? 'Glossar durchsuchen');
    const form = document.createElement('div');
    form.className = 'gloss-overlay-inner';
    const label = document.createElement('label');
    label.htmlFor = 'gloss-search';
    label.className = 'gloss-overlay-label';
    label.textContent = labels.search ?? 'Glossar durchsuchen';
    const input = document.createElement('input');
    input.id = 'gloss-search';
    input.type = 'search';
    input.autocomplete = 'off';
    input.placeholder = labels.placeholder ?? '';
    const status = document.createElement('p');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    status.dataset.glossStatus = '';
    const list = document.createElement('ul');
    list.className = 'gloss-overlay-list';
    // picking a result closes the overlay; in the offline file the page changes without a
    // reload, so the modal would otherwise stay open over the new page (review R2)
    list.addEventListener('click', (ev) => {
      if ((ev.target as Element | null)?.closest('a')) overlay?.close();
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-light gloss-overlay-close';
    close.textContent = labels.closeEsc ?? 'Schliessen (Esc)';
    close.addEventListener('click', () => overlay?.close());
    input.addEventListener('input', () => renderResults(list, input.value));
    // Esc closes the overlay at once (in a search field Chrome would first clear the text).
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        overlay?.close();
      }
    });
    form.append(label, input, status, list, close);
    overlay.append(form);
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) overlay?.close();
    });
    document.body.append(overlay);
    renderResults(list, '');
  }
  if (!overlay.open) overlay.showModal();
  overlay.querySelector('input')?.focus();
}

/**
 * Single-key shortcuts can be switched off on the about page (WCAG 2.1.4, DECISIONS D-34).
 * Stored in localStorage `dp-prefs-v1`; without storage the shortcut stays on.
 */
export const PREFS_KEY = 'dp-prefs-v1';
export function shortcutsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return true;
    const prefs = JSON.parse(raw) as { shortcuts?: boolean };
    return prefs.shortcuts !== false;
  } catch {
    return true;
  }
}

/**
 * Idempotent (D-48): the offline file calls it after every route change. Each call closes an
 * open popover, removes the document listeners of the previous call and links the new sections.
 */
export function initGlossary(): void {
  const sc = scope('glossary');
  const { signal } = sc;
  sc.cleanup(() => {
    closePopover(false);
    // a new page starts with a fresh «G» overlay (empty search), as on the website (review PC R3)
    if (overlay?.open) overlay.close();
    overlay?.remove();
    overlay = null;
  });
  if (!load()) return;
  // if linking fails in an old browser, the listeners below still come: popovers of the links
  // rendered at build time and the «G» overlay keep working (review I9)
  try {
    document.querySelectorAll<HTMLElement>('[data-gloss-scope]').forEach(linkScope);
  } catch (e) {
    console.warn('Dry Powder: glossary links skipped', e);
  }
  document.addEventListener(
    'click',
    (ev) => {
      const a = (ev.target as Element | null)?.closest<HTMLElement>('a.gloss[data-gloss]');
      if (a) {
        ev.preventDefault();
        if (pop && opener === a) closePopover();
        else openPopover(a, a.dataset.gloss ?? '');
        return;
      }
      if (pop && !(ev.target as Element | null)?.closest('.gloss-pop')) closePopover(false);
    },
    { signal },
  );
  document.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key === 'Escape' && pop) {
        closePopover();
        return;
      }
      // the target can be the document itself (no focused element), which has no closest()
      const target = ev.target instanceof Element ? ev.target : null;
      const typing = !!target?.closest('input, textarea, select, [contenteditable="true"]');
      if (
        (ev.key === 'g' || ev.key === 'G') &&
        !ev.metaKey &&
        !ev.ctrlKey &&
        !ev.altKey &&
        !typing &&
        shortcutsEnabled()
      ) {
        ev.preventDefault();
        openOverlay();
      }
    },
    { signal },
  );
}
