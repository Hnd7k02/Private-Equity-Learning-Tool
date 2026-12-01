/**
 * Client script of TopNav.astro:
 * - «Weiterlernen» points at the first open section and is updated whenever progress changes.
 *   Without storage it stays on module 01.
 * - The sticky header must not cover a focused element or an anchor target (WCAG 2.2, 2.4.11
 *   «Focus Not Obscured»): the scroll padding of the page follows the real header height, which
 *   grows to two rows on phones. Without JavaScript TopNav.astro falls back to a typical height.
 */
import { firstOpen, loadProgress, onProgress, type Progress } from '@/lib/progress';
import { modulePath } from '@/i18n/routes';

function setContinue(p: Progress): void {
  const target = firstOpen(p);
  document.querySelectorAll<HTMLAnchorElement>('a[data-continue-link]').forEach((a) => {
    a.setAttribute('href', modulePath(target.slug, target.section));
  });
}

function followHeaderHeight(): void {
  const header = document.querySelector<HTMLElement>('header.topnav');
  if (!header) return;
  const root = document.documentElement;
  const apply = () => {
    const sticky = getComputedStyle(header).position === 'sticky';
    const h = sticky ? Math.ceil(header.getBoundingClientRect().height) : 0;
    // TopNav.astro turns this into the scroll padding of the page
    root.style.setProperty('--dp-topnav-h', `${h}px`);
  };
  apply();
  if (typeof ResizeObserver === 'function') new ResizeObserver(apply).observe(header);
  else addEventListener('resize', apply);
}

export function initTopNav(): void {
  setContinue(loadProgress());
  onProgress(setContinue);
  followHeaderHeight();
}
