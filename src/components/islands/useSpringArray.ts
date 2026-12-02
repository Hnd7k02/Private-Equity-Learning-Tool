/**
 * Spring morph for the «Rendite» labs (waterfall, lbo): animates an array of numbers (chart
 * geometry) with the damped spring of the design tokens, but only when `animKey` changes
 * (scenario chip, toggle). Any other change of `target` (slider, resize) jumps at once, also in
 * the middle of a running morph, so values that follow a slider never lag behind.
 * Reduced motion: always instant.
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lerpArray, springEase } from '@/lib/labs/rendite-kit';

export function useSpringArray(
  target: number[],
  animKey: string | number,
  instant: boolean,
  duration = 680,
): number[] {
  const [value, setValue] = useState<number[]>(target);
  const current = useRef<number[]>(target);
  const lastKey = useRef(animKey);
  const raf = useRef<number | null>(null);

  useLayoutEffect(() => {
    const keyChanged = animKey !== lastKey.current;
    lastKey.current = animKey;
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    const canAnimate =
      keyChanged &&
      !instant &&
      typeof requestAnimationFrame !== 'undefined' &&
      current.current.length === target.length;
    if (!canAnimate) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current.slice();
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / duration));
      const next = k >= 1 ? target : lerpArray(from, target, springEase(k));
      current.current = next;
      setValue(next);
      raf.current = k < 1 ? requestAnimationFrame(step) : null;
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [target.join(','), animKey, instant, duration]);

  return value;
}
