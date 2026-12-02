/**
 * Home page: the hero button follows the stored progress. Without progress it reads «Mit 01
 * Landkarte starten»; once anything is done it reads «Weiter mit 04 Buyout & LBO» (the module of
 * the first open unit, the same target as «Weiterlernen», whose href TopNav sets). The labels are
 * rendered on the server into `data-hero-continue` (slug → label), so no number is typed here.
 */
import { firstOpen, loadProgress, onProgress, type Progress } from '@/lib/progress';
import { scope } from '@/lib/lifecycle';

/** Label for the hero button, or null to keep the server label (nothing started yet). */
export function heroContinueLabel(p: Progress, labels: Record<string, string>): string | null {
  const started = Object.keys(p.sections).length > 0 || Object.keys(p.quiz).length > 0;
  if (!started) return null;
  return labels[firstOpen(p).slug] ?? null;
}

/** Idempotent (D-48): a second call drops the progress subscription of the first. */
export function initResume(): void {
  const s = scope('resume');
  const a = document.querySelector<HTMLAnchorElement>('a[data-hero-continue]');
  const span = a?.querySelector<HTMLElement>('[data-hero-continue-label]');
  if (!a || !span) return;
  let labels: Record<string, string> = {};
  try {
    labels = JSON.parse(a.dataset.heroContinue ?? '{}') as Record<string, string>;
  } catch {
    return;
  }
  const initial = span.textContent ?? '';
  const apply = (p: Progress) => {
    const next = heroContinueLabel(p, labels) ?? initial;
    if (span.textContent !== next) span.textContent = next;
  };
  apply(loadProgress());
  s.cleanup(onProgress(apply));
}
