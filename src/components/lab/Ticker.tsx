/**
 * Ticker number: a value that rolls to its new value on an isolated change (scenario button,
 * phase, toggle) and follows a slider without delay (DECISIONS D-42 of Forward First). The roll
 * eases out (useNumberTween): it starts with the spring of the chart and never passes the target.
 * Reduced motion: always instant.
 */
import type { JSX } from 'preact';
import { usePrefersReducedMotion } from '@/components/ui/hooks';
import { useNumberTween } from './useNumberTween';

export interface TickerProps {
  value: number;
  format: (v: number) => string;
  /** Animation length in ms (default 680, the spring length of the design tokens). */
  duration?: number;
  class?: string;
}

export function Ticker({ value, format, duration = 680, class: cls }: TickerProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const finite = Number.isFinite(value);
  const shown = useNumberTween(finite ? value : 0, duration, rm || !finite);
  return <span class={cls}>{format(finite ? shown : value)}</span>;
}
