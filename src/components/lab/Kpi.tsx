/**
 * KPI tiles on the dark stage (docs/design/C-Labor.dc.html): the first tile is white
 * (main result), the others glass. Values are ticker numbers; optional sparkline and tone.
 * With a `base`, a tile adds a delta line «▲ +0.74× ggü. Basis» that rolls with the value
 * and judges the change in colour when `better` says which direction is good. At the base the
 * line stays empty; its height is always reserved, so tiles never jump.
 *
 * KpiDock is the compact copy for the phone dock (LabShell): aria-hidden, values without delay.
 */
import type { JSX } from 'preact';
import { MINUS } from '@/lib/format';
import { lab as labDict } from '@/i18n/dict/lab';
import { translator } from '@/i18n/types';
import { Ticker } from './Ticker';

const t = translator(labDict, 'de');

export interface KpiDef {
  id: string;
  label: string;
  value: number;
  format: (v: number) => string;
  /** Small line under the value (e.g. "Jahr 4" or "brutto 2.17×"). */
  sub?: string;
  /** Emphasis colour of the value (lp/gp: semantic; bad: a warning in orange, never red). */
  tone?: 'default' | 'good' | 'bad' | 'lp' | 'gp';
  /** Optional sparkline values (drawn as a tiny polyline). */
  spark?: number[];
  /** Highlight as the main tile (white). Default: first tile. */
  main?: boolean;
  /** Value of the base case: adds the delta line. */
  base?: number;
  /** Formats the difference with its sign (default: the value format with + or −). */
  delta?: (d: number) => string;
  /** Which direction of the delta is better (colours it). Default: none. */
  better?: 'up' | 'down' | 'none';
  /** Show in the phone dock (default: the first three tiles). */
  pin?: boolean;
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

/** Default delta format: the value format of |d| with a plus or a typographic minus. */
export function signedDelta(format: (v: number) => string): (d: number) => string {
  return (d) => {
    const body = format(Math.abs(d));
    if (d > 0) return `+${body}`;
    if (d < 0) return `${MINUS}${body}`;
    return body;
  };
}

export interface DeltaState {
  /** -1, 0 or 1: direction of the change at display precision (0 = equal to the base). */
  dir: -1 | 0 | 1;
  /** same: equal at display precision; na: value or base not finite (no delta shown) */
  judge: 'better' | 'worse' | 'neutral' | 'same' | 'na';
}

/** Direction and judgement of a KPI against its base (pure, unit-tested). */
export function deltaState(k: Pick<KpiDef, 'value' | 'base' | 'format' | 'better'>): DeltaState {
  const base = k.base;
  if (base === undefined || !Number.isFinite(base) || !Number.isFinite(k.value)) {
    return { dir: 0, judge: 'na' };
  }
  if (k.format(k.value) === k.format(base)) return { dir: 0, judge: 'same' };
  const dir = k.value > base ? 1 : -1;
  const good = k.better === 'up' ? dir : k.better === 'down' ? -dir : 0;
  return { dir, judge: good > 0 ? 'better' : good < 0 ? 'worse' : 'neutral' };
}

function Chevron({ dir }: { dir: -1 | 1 }): JSX.Element {
  return (
    <svg class="kpi-delta-icon" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d={dir > 0 ? 'M2.5 7.5L6 4l3.5 3.5' : 'M2.5 4.5L6 8l3.5-3.5'}
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

function Delta({ k }: { k: KpiDef }): JSX.Element {
  const s = deltaState(k);
  const fmt = k.delta ?? signedDelta(k.format);
  const d = k.value - (k.base ?? 0);
  // at the base (or without a finite value) the line stays empty but keeps its height
  if (s.dir === 0) return <dd class="kpi-delta is-same" aria-hidden="true" />;
  return (
    <dd class={`kpi-delta is-${s.judge}`}>
      <span class="sr-only">{t('lab.kpi.delta')} </span>
      <Chevron dir={s.dir} />
      <Ticker value={d} format={fmt} />
      <span class="kpi-delta-vs"> {t('lab.kpi.vsBase')}</span>
    </dd>
  );
}

const isMain = (k: KpiDef, i: number) => k.main ?? i === 0;

export function KpiRow({ items, label }: { items: KpiDef[]; label: string }): JSX.Element {
  return (
    <dl class="kpi-row" aria-label={label}>
      {items.map((k, i) => (
        <div
          key={k.id}
          class={`kpi ${isMain(k, i) ? 'is-main' : ''} tone-${k.tone ?? 'default'}`}
          data-kpi={k.id}
        >
          <dt class="kpi-label">{k.label}</dt>
          <dd class="kpi-value">
            <Ticker value={k.value} format={k.format} />
          </dd>
          {k.base !== undefined && <Delta k={k} />}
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

/** The KPIs of the phone dock: the pinned ones, or the first three. */
export function dockItems(items: KpiDef[]): KpiDef[] {
  const pinned = items.filter((k) => k.pin);
  return (pinned.length ? pinned : items).slice(0, 3);
}

/** Compact, decorative copy of the KPI row for the phone dock (the real row stays the source). */
export function KpiDock({ items }: { items: KpiDef[] }): JSX.Element {
  const all = dockItems(items);
  return (
    <div class="kpi-dock" aria-hidden="true">
      {all.map((k) => {
        const s = deltaState(k);
        const text = k.format(k.value);
        return (
          <div
            key={k.id}
            class={`kpi-dock-item ${isMain(k, items.indexOf(k)) ? 'is-main' : ''} tone-${k.tone ?? 'default'}`}
            style={{ '--len': text.length + (s.dir !== 0 ? 1.5 : 0) }}
          >
            <span class="kpi-dock-label">{k.label}</span>
            <span class="kpi-dock-value">
              {text}
              {s.dir !== 0 && (
                <span class={`kpi-dock-delta is-${s.judge}`}>
                  <Chevron dir={s.dir} />
                </span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
