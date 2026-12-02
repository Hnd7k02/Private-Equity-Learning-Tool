/**
 * Hooks of the home page islands (hero monitor, Fund-Zeitraffer): visibility by ratio and the
 * visibility of the browser tab. The shared hooks live in src/components/ui/hooks.ts.
 */
import { useEffect, useState } from 'preact/hooks';
import type { RefObject } from 'preact';

/**
 * True while at least `threshold` (0..1) of the element is visible. Starts false, so nothing
 * autoplays before the observer has answered. Without IntersectionObserver: always true.
 */
export function useVisibleRatio<T extends Element>(ref: RefObject<T>, threshold = 0.5): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setV(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        const e = es[es.length - 1];
        if (e) setV(e.isIntersecting && e.intersectionRatio >= threshold - 0.001);
      },
      { threshold: [0, threshold] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref.current, threshold]);
  return v;
}

/** True while the browser tab is visible (document.visibilityState). */
export function usePageVisible(): boolean {
  const [v, setV] = useState(true);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const on = () => setV(document.visibilityState !== 'hidden');
    on();
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return v;
}

/**
 * Only one moving figure at a time: the Fund-Zeitraffer marks <html> while it is in view or
 * drawing/playing (`data-zr-active`), and the hero monitor holds its autoplay meanwhile.
 */
export const ZR_ACTIVE_ATTR = 'data-zr-active';
export const ZR_ACTIVE_EVENT = 'dp:zr-active';

export function setZeitrafferActive(active: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const was = root.hasAttribute(ZR_ACTIVE_ATTR);
  if (was === active) return;
  if (active) root.setAttribute(ZR_ACTIVE_ATTR, '');
  else root.removeAttribute(ZR_ACTIVE_ATTR);
  window.dispatchEvent(new CustomEvent(ZR_ACTIVE_EVENT, { detail: { active } }));
}

/** True while the Fund-Zeitraffer is in view or moving. */
export function useZeitrafferActive(): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    const on = () => setV(document.documentElement.hasAttribute(ZR_ACTIVE_ATTR));
    on();
    window.addEventListener(ZR_ACTIVE_EVENT, on);
    return () => window.removeEventListener(ZR_ACTIVE_EVENT, on);
  }, []);
  return v;
}

/** Event the hero monitor sends to the Fund-Zeitraffer: «show this year». */
export const ZR_SEEK_EVENT = 'dp:zr-seek';
/** Data attribute on <html> that keeps a seek request until the Zeitraffer has hydrated. */
export const ZR_SEEK_ATTR = 'data-zr-seek';

/** Asks the Fund-Zeitraffer to show `year` (now, or once it has hydrated). */
export function requestZeitrafferYear(year: number): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute(ZR_SEEK_ATTR, String(year));
  window.dispatchEvent(new CustomEvent(ZR_SEEK_EVENT, { detail: { year } }));
}

/** Takes a pending seek request (set before the Zeitraffer hydrated), or null. */
export function takeZeitrafferRequest(): number | null {
  if (typeof document === 'undefined') return null;
  const raw = document.documentElement.getAttribute(ZR_SEEK_ATTR);
  document.documentElement.removeAttribute(ZR_SEEK_ATTR);
  const y = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(y) ? y : null;
}
