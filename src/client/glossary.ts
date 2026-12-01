/**
 * Glossary on every page (§5, §11):
 * - links the first mention of each term per module section (.prose[data-gloss-scope]) with
 *   the regexes from src/data/glossary.ts (progressive enhancement: the text is complete without);
 * - opens a popover on click/tap (Esc, click outside or the close button close it; focus returns);
 * - «G» opens the glossary search overlay, «Esc» closes it.
 * The entries come from the JSON block #glossary-data rendered by BaseLayout.
 */
import type { GlossaryEntry } from '@/data/glossary-types';
import { compileTerms, linkSegments } from '@/lib/glosslink';
import { fold, searchText, searchTokens, matchesTokens } from '@/lib/glossary';

type Entry = Pick<
  GlossaryEntry,
  'id' | 'term' | 'en' | 'def' | 'ex' | 'cat' | 're' | 'cs' | 'prio'
>;

let entries: Entry[] = [];
let byId = new Map<string, Entry>();
let glossaryHref = '';
let labels: Record<string, string> = {};

function load(): boolean {
  const el = document.getElementById('glossary-data');
  if (!el?.textContent) return false;
  const data = JSON.parse(el.textContent) as {
    entries: Entry[];
    href: string;
    labels: Record<string, string>;
  };
  entries = data.entries;
  byId = new Map(entries.map((e) => [e.id, e]));
  glossaryHref = data.href;
  labels = data.labels;
  return true;
}

const SKIP =
  'a, button, code, pre, h1, h2, h3, h4, summary, svg, .num, .fact, .formula, .lab-shell, [data-figure], [data-no-gloss], .qz';

function linkScope(scope: HTMLElement): void {
  const terms = compileTerms(entries);
  const used = new Set<string>();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest(SKIP) || !n.nodeValue?.trim()
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const nodes: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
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

/* ---------- Popover ---------- */
let pop: HTMLElement | null = null;
let opener: HTMLElement | null = null;

function closePopover(returnFocus = true): void {
  if (!pop) return;
  pop.remove();
  pop = null;
  if (returnFocus) opener?.focus();
  opener = null;
}

function openPopover(a: HTMLElement, id: string): void {
  const e = byId.get(id);
  if (!e) return;
  closePopover(false);
  opener = a;
  pop = document.createElement('div');
  pop.className = 'gloss-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-labelledby', 'gloss-pop-title');
  pop.innerHTML = '';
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
  close.innerHTML =
    '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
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
  more.textContent = labels.more ?? 'Im Glossar';
  pop.append(more);
  document.body.append(pop);
  const r = a.getBoundingClientRect();
  const w = Math.min(380, window.innerWidth - 32);
  pop.style.width = `${w}px`;
  const left = Math.max(
    16,
    Math.min(window.scrollX + r.left, window.scrollX + window.innerWidth - w - 16),
  );
  pop.style.left = `${left}px`;
  pop.style.top = `${window.scrollY + r.bottom + 8}px`;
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

export function initGlossary(): void {
  if (!load()) return;
  document.querySelectorAll<HTMLElement>('[data-gloss-scope]').forEach(linkScope);
  document.addEventListener('click', (ev) => {
    const a = (ev.target as Element | null)?.closest<HTMLElement>('a.gloss[data-gloss]');
    if (a) {
      ev.preventDefault();
      if (pop && opener === a) closePopover();
      else openPopover(a, a.dataset.gloss ?? '');
      return;
    }
    if (pop && !(ev.target as Element | null)?.closest('.gloss-pop')) closePopover(false);
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && pop) {
      closePopover();
      return;
    }
    const target = ev.target as HTMLElement | null;
    const typing =
      target?.closest('input, textarea, select, [contenteditable="true"]') !== null &&
      target?.closest('input, textarea, select, [contenteditable="true"]') !== undefined;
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
  });
}
