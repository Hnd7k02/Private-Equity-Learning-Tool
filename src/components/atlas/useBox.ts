/**
 * Size of an element in CSS pixels (ResizeObserver), width and height. The plot height of the
 * matrix comes from CSS (so the server-rendered HTML already has the right height and nothing
 * jumps on hydration); the island reads it back here. `fallback` is used before mount (SSR).
 */
import { useLayoutEffect, useState } from 'preact/hooks';
import type { RefObject } from 'preact';

export interface BoxSize {
  w: number;
  h: number;
}

export function useBoxSize<T extends HTMLElement>(ref: RefObject<T>, fallback: BoxSize): BoxSize {
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = (w: number, h: number) =>
      setSize((prev) =>
        Math.abs(prev.w - w) > 0.5 || Math.abs(prev.h - h) > 0.5 ? { w, h } : prev,
      );
    // The padding box: absolute children (and their % positions) are laid out in it.
    const read = () => apply(el.clientWidth, el.clientHeight);
    if (el.clientWidth) read();
    if (typeof ResizeObserver === 'undefined') return;
    let raf = 0;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box?.width) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(read);
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [ref.current]);
  return size;
}
