/**
 * Legend entry «Basisfall (gestrichelt)» for the base-case ghost in the lab charts. It keeps its
 * space while hidden (no layout shift) and fades in with the ghost; the ghost itself is
 * decorative, this entry carries its meaning.
 */
import type { JSX } from 'preact';
import { chart as chartDict } from '@/i18n/dict/chart';
import { translator } from '@/i18n/types';
import '@/styles/labs/chart-kit.css';

const t = translator(chartDict, 'de');

export function GhostLegend(p: { show: boolean; label?: string; class?: string }): JSX.Element {
  return (
    <span
      class={`ghost-key ${p.class ?? ''}`}
      data-on={p.show ? 'true' : 'false'}
      aria-hidden={p.show ? undefined : 'true'}
    >
      <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true" class="ghost-key-sw">
        <rect x="1" y="1" width="20" height="8" rx="2" />
      </svg>
      {p.label ?? t('chart.ghost')}
    </span>
  );
}

/**
 * The same entry drawn inside a chart SVG, right-aligned at (x, y): no extra row in the layout.
 * Rendered only while the ghost is shown (it sits in the chart's own head room).
 */
export function SvgGhostKey(p: { x: number; y: number; label?: string }): JSX.Element {
  const label = p.label ?? t('chart.ghost');
  return (
    <g class="ghost-key-svg ghost-in" aria-hidden="true">
      <rect class="ghost-key-sw-svg" x={p.x - 20} y={p.y - 8} width={20} height={9} rx={2} />
      <text x={p.x - 27} y={p.y} text-anchor="end">
        {label}
      </text>
    </g>
  );
}
