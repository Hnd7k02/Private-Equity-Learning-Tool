/**
 * Ticker number: a value that rolls to its new value on an isolated change (scenario button,
 * phase, toggle) and follows a slider without delay (useTween, DECISIONS D-42 of Forward First).
 * Reduced motion: always instant.
 */
import type { JSX } from 'preact';
import { usePrefersReducedMotion, useTween } from '@/components/ui/hooks';

export interface TickerProps {
  value: number;
  format: (v: number) => string;
  /** Animation length in ms (default 680, the spring length of the design tokens). */
  duration?: number;
  class?: string;
}

export function Ticker({ value, format, duration = 680, class: cls }: TickerProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const shown = useTween(
    Number.isFinite(value) ? value : 0,
    duration,
    rm || !Number.isFinite(value),
  );
  return <span class={cls}>{format(Number.isFinite(value) ? shown : value)}</span>;
}
