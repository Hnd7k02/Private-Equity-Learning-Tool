/**
 * Glossary page: live search (also from ?q=), category filter, empty state. Without
 * JavaScript the complete A–Z list is shown.
 */
import { matchesTokens, searchTokens } from '@/lib/glossary';

export function initGlossaryPage(): void {
  const root = document.querySelector<HTMLElement>('[data-glossary-page]');
  if (!root) return;
  const input = root.querySelector<HTMLInputElement>('#glossary-q');
  const items = [...root.querySelectorAll<HTMLElement>('[data-term]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-letter-group]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-cat-filter]')];
  const empty = root.querySelector<HTMLElement>('[data-empty]');
  const status = root.querySelector<HTMLElement>('[data-count]');
  let cat = '';

  const apply = () => {
    const tokens = searchTokens(input?.value ?? '');
    let shown = 0;
    for (const el of items) {
      const ok = matchesTokens(el.dataset.search ?? '', tokens) && (!cat || el.dataset.cat === cat);
      el.hidden = !ok;
      if (ok) shown++;
    }
    for (const g of groups) g.hidden = !g.querySelector('[data-term]:not([hidden])');
    if (empty) empty.hidden = shown > 0;
    if (status)
      status.textContent = (status.dataset.template ?? '{n}').replace('{n}', String(shown));
    const url = new URL(location.href);
    const q = input?.value.trim() ?? '';
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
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
}
