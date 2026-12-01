/**
 * KPI tiles on the dark stage (docs/design/C-Labor.dc.html): the first tile is white
 * (main result), the others glass. Values are ticker numbers; optional sparkline and tone.
 */
import type { JSX } from 'preact';
import { Ticker } from './Ticker';

export interface KpiDef {
  id: string;
  label: string;
  value: number;
  format: (v: number) => string;
  /** Small line under the value (e.g. "Jahr 4" or "brutto 2.17×"). */
  sub?: string;
  /** Emphasis colour of the value. */
  tone?: 'default' | 'good' | 'bad' | 'lp' | 'gp';
  /** Optional sparkline values (drawn as a tiny polyline). */
  spark?: number[];
  /** Highlight as the main tile (white). Default: first tile. */
  main?: boolean;
}

function Spark({ values }: { values: number[] }): JSX.Element | null {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map(
      (v, i) =>
        `${((i / (values.length - 1)) * 100).toFixed(1)},${(22 - ((v - min) / span) * 20).toFixed(1)}`,
    )
    .join(' ');
  return (
    <svg class="kpi-spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  );
}

export function KpiRow({ items, label }: { items: KpiDef[]; label: string }): JSX.Element {
  return (
    <dl class="kpi-row" aria-label={label}>
      {items.map((k, i) => (
        <div
          key={k.id}
          class={`kpi ${(k.main ?? i === 0) ? 'is-main' : ''} tone-${k.tone ?? 'default'}`}
          data-kpi={k.id}
        >
          <dt class="kpi-label">{k.label}</dt>
          <dd class="kpi-value">
            <Ticker value={k.value} format={k.format} />
          </dd>
          {k.sub && <dd class="kpi-sub">{k.sub}</dd>}
          {k.spark && (
            <dd class="kpi-spark-wrap">
              <Spark values={k.spark} />
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
