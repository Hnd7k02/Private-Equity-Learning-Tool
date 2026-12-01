/**
 * Client script of TopNav.astro: «Weiterlernen» points at the first open section and is
 * updated whenever progress changes. Without storage it stays on module 01.
 */
import { firstOpen, loadProgress, onProgress, type Progress } from '@/lib/progress';
import { modulePath } from '@/i18n/routes';

function setContinue(p: Progress): void {
  const target = firstOpen(p);
  document.querySelectorAll<HTMLAnchorElement>('a[data-continue-link]').forEach((a) => {
    a.setAttribute('href', modulePath(target.slug, target.section));
  });
}

export function initTopNav(): void {
  setContinue(loadProgress());
  onProgress(setContinue);
}
