/**
 * Number tween for the lab Ticker: the same jump rules as useTween (D-42: a value that follows a
 * slider, a quick series of changes or reduced motion lands at once), but with an ease-out curve.
 * The geometry of a scenario switch springs (fast start); numbers that ease in would lag behind
 * the bars, and a spring would show values the core never produced. Ease-out starts with the
 * geometry and never passes the target.
 */
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { sinceSlide } from '@/components/ui/hooks';
import { tweenProgress, tweenShouldJump } from '@/lib/anim';

/** easeOutCubic: fast start, no overshoot (pure). */
export const easeOut = (k: number): number => 1 - (1 - k) ** 3;

export function useNumberTween(target: number, duration = 680, instant = false): number {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  current.current = value;
  const raf = useRef<number | null>(null);
  const lastChange = useRef(Number.NEGATIVE_INFINITY);
  const animUntil = useRef(0);

  useLayoutEffect(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const running = now < animUntil.current;
    const sinceLastChange = now - lastChange.current;
    lastChange.current = now;
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    if (
      typeof requestAnimationFrame === 'undefined' ||
      tweenShouldJump({ instant, running, sinceLastChange, duration, sinceSlide: sinceSlide(now) })
    ) {
      animUntil.current = 0;
      setValue(target);
      return;
    }
    const from = current.current;
    animUntil.current = now + duration;
    const step = (time: number) => {
      const k = tweenProgress(time, now, duration);
      setValue(k >= 1 ? target : from + (target - from) * easeOut(k));
      raf.current = k < 1 ? requestAnimationFrame(step) : null;
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [target, duration, instant]);

  return value;
}
