/**
 * Client script of TopNav.astro:
 * - «Weiterlernen» points at the first open section and is updated whenever progress changes.
 *   Without storage it stays on module 01.
 * - The sticky header must not cover a focused element or an anchor target (WCAG 2.2, 2.4.11
 *   «Focus Not Obscured»): `--dp-topnav-h` follows the real header height and drives the scroll
 *   padding of the page. It keeps the full height while the phone header is slid away, so a
 *   target never ends up under the header when it comes back.
 * - `--dp-topnav-visible` is the height you actually see (0 while slid away): the `top` of other
 *   sticky bars (glossary tools, about table of contents) follows it.
 * - Scrolled state (`data-scrolled`, soft shadow), light bar over dark surfaces
 *   (`data-over-dark`) and, below 768 px, hide on scroll down / show on scroll up
 *   (`data-hidden`). Never hidden while focus is in the header. Transform only: no layout shift.
 */
import { firstOpen, loadProgress, onProgress, type Progress } from '@/lib/progress';
import { modulePath } from '@/i18n/routes';
import { scope } from '@/lib/lifecycle';

/** Dark surfaces the glass header can sit over. Others can opt in with `data-dark-surface`. */
const DARK = '.lab-band, .lab-stage, .desk, [data-dark-surface]';
/** Phone header: hide after this much downward scroll, show after this much upward scroll. */
const HIDE_AFTER = 64;
const SHOW_AFTER = 24;
const HIDE_FROM_Y = 120;

function setContinue(p: Progress): void {
  const target = firstOpen(p);
  document.querySelectorAll<HTMLAnchorElement>('a[data-continue-link]').forEach((a) => {
    a.setAttribute('href', modulePath(target.slug, target.section));
  });
}

/**
 * Idempotent (D-48): a second call (the offline file calls it after every route change) first
 * removes the listeners, observers and subscriptions of the previous call.
 */
export function initTopNav(): void {
  const s = scope('topnav');
  const { signal } = s;
  setContinue(loadProgress());
  s.cleanup(onProgress(setContinue));

  const header = document.querySelector<HTMLElement>('header.topnav');
  if (!header) return;
  // the offline file keeps the header across pages: start each page with it shown and light
  header.removeAttribute('data-hidden');
  header.removeAttribute('data-over-dark');
  const root = document.documentElement;
  const phone = matchMedia('(max-width: 767px)');
  let height = 0;
  let hidden = false;

  const publish = () => {
    root.style.setProperty('--dp-topnav-h', `${height}px`);
    root.style.setProperty('--dp-topnav-visible', `${hidden ? 0 : height}px`);
  };
  const setHidden = (h: boolean) => {
    if (h === hidden) return;
    hidden = h;
    header.toggleAttribute('data-hidden', h);
    publish();
  };

  const measure = () => {
    const sticky = getComputedStyle(header).position === 'sticky';
    height = sticky ? Math.ceil(header.getBoundingClientRect().height) : 0;
    publish();
    watchDark();
  };

  /* ---- scroll: scrolled state and hide/show (rAF-throttled, reads only scrollY) ---- */
  let lastY = scrollY;
  let anchorY = scrollY; // where the current scroll direction started
  let dir = 0;
  let ticking = false;
  const onFrame = () => {
    ticking = false;
    const y = Math.max(0, scrollY);
    header.toggleAttribute('data-scrolled', y > 8);
    const d = Math.sign(y - lastY);
    if (d !== 0 && d !== dir) {
      dir = d;
      anchorY = lastY;
    }
    lastY = y;
    if (!phone.matches || y <= HIDE_FROM_Y / 2) {
      setHidden(false);
      return;
    }
    if (header.contains(document.activeElement)) return setHidden(false);
    if (dir > 0 && y > HIDE_FROM_Y && y - anchorY > HIDE_AFTER) setHidden(true);
    else if (dir < 0 && anchorY - y >= SHOW_AFTER) setHidden(false);
  };
  addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          if (s.active) onFrame();
        });
      }
    },
    { passive: true, signal },
  );
  header.addEventListener('focusin', () => setHidden(false), { signal });
  phone.addEventListener?.(
    'change',
    () => {
      setHidden(false);
      measure();
    },
    { signal },
  );

  /* ---- light bar over dark surfaces: observe only the strip under the header ---- */
  let io: IntersectionObserver | null = null;
  const over = new Set<Element>();
  function watchDark(): void {
    if (typeof IntersectionObserver !== 'function') return;
    const targets = document.querySelectorAll(DARK);
    if (!targets.length) {
      io?.disconnect();
      header!.removeAttribute('data-over-dark');
      return;
    }
    io?.disconnect();
    over.clear();
    const bottom = Math.max(0, innerHeight - Math.max(height, 1));
    io = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          if (e.isIntersecting) over.add(e.target);
          else over.delete(e.target);
        }
        header!.toggleAttribute('data-over-dark', over.size > 0);
      },
      { rootMargin: `0px 0px -${bottom}px 0px` },
    );
    targets.forEach((t) => io!.observe(t));
  }
  s.cleanup(() => io?.disconnect());

  measure();
  onFrame();
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(measure);
    ro.observe(header);
    s.cleanup(() => ro.disconnect());
  } else addEventListener('resize', measure, { signal });
  // also catches a phone turned to landscape, where the header stops being sticky
  let resizeTimer = 0;
  addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measure, 150);
    },
    { signal },
  );
  s.cleanup(() => clearTimeout(resizeTimer));
}
