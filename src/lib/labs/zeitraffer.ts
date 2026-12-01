/**
 * Fund-Zeitraffer (docs/MASTER_PROMPT.md §8.1): pure logic behind the light hero card on the
 * home page and in module 03. Fed by `exampleFund()` (simulateFund of the example fund).
 *
 * Position model: `pos` runs continuously from 0 (commitment) to `life` (end of the fund). The
 * J-curve is drawn up to `pos`, the scrubber sits at `pos`, and the KPIs show the year whose
 * column the scrubber is in (`activeYear`, the end-of-year values of that year). During playback
 * the KPI year changes every 10 s / 12 ≈ 833 ms; the ticker rolls the numbers in 680 ms, so they
 * arrive together with the line at the year end.
 */
import { clamp } from '@/lib/chart';
import type { FundResult, FundRow } from '@/lib/pm';
import { cumulativeSeries, type Margins } from './fundchart';

/** Playback length for the whole fund life (12 years in 10 seconds). */
export const ZR_PLAY_MS = 10_000;

/** Year shown when the card loads (mid-way: the dive is visible, the rest dimmed). */
export const ZR_START_YEAR = 7;

export type PhaseId = 'calls' | 'trough' | 'exits' | 'balance';

export interface Phase {
  id: PhaseId;
  /** First and last year of the phase (inclusive). */
  from: number;
  to: number;
  /** Year the phase button jumps to (the key year of the phase). */
  jump: number;
}

/**
 * The four phases from the core results: calls until the year before the trough, the trough and
 * the year after, exits up to break-even, balance until the end. For the example fund this gives
 * J1–3 · J4–5 · J6–8 · J9–12 (MASTER_PROMPT §8.1).
 */
export function zrPhases(r: FundResult): Phase[] {
  const life = r.rows.length;
  // the trough phase needs two years and the exits at least one after it
  const tr = clamp(r.summary.trough.year, 2, Math.max(2, life - 3));
  const be = clamp(r.summary.breakEvenYear ?? life - 1, tr + 2, Math.max(tr + 2, life - 1));
  return [
    { id: 'calls', from: 1, to: tr - 1, jump: tr - 1 },
    { id: 'trough', from: tr, to: tr + 1, jump: tr },
    { id: 'exits', from: tr + 2, to: be, jump: be },
    { id: 'balance', from: be + 1, to: life, jump: life },
  ];
}

/** Phase that contains `year` (the last phase for anything beyond). */
export function phaseOf(year: number, phases: readonly Phase[]): Phase {
  return phases.find((p) => year >= p.from && year <= p.to) ?? phases[phases.length - 1]!;
}

/** Year (1..life) whose column the scrubber at `pos` is in; a whole number stays itself. */
export function activeYear(pos: number, life: number): number {
  return clamp(Math.ceil(pos - 1e-9), 1, life);
}

/** Playback step: advances `pos` by `dtMs` at `life` years per `playMs`, capped at `life`. */
export function advance(pos: number, dtMs: number, life: number, playMs = ZR_PLAY_MS): number {
  return Math.min(life, pos + (Math.max(0, dtMs) * life) / playMs);
}

export type PlayState = 'idle' | 'playing' | 'paused';
export type PlayEvent = 'toggle' | 'end' | 'seek';

/**
 * Play button state machine: idle → playing (from 0) → paused → playing (resume) → … → idle at
 * the end. Seeking (slider, phase, tap) stops playback; the next play starts from 0 again.
 */
export function nextPlayState(s: PlayState, e: PlayEvent): PlayState {
  if (e === 'end' || e === 'seek') return 'idle';
  return s === 'playing' ? 'paused' : 'playing';
}

/** Where playback starts: resume from a pause, otherwise from the commitment (year 0). */
export function playStart(s: PlayState, pos: number): number {
  return s === 'paused' ? pos : 0;
}

/** KPI values of one year. */
export interface ZrKpis {
  year: number;
  dpi: number;
  tvpi: number;
  /** Interim net IRR, NaN where the core has none (year 1). */
  irr: number;
  cumNet: number;
}

export function zrKpis(rows: readonly FundRow[], year: number): ZrKpis {
  const r = rows[clamp(year, 1, rows.length) - 1]!;
  return { year: r.t, dpi: r.dpi, tvpi: r.tvpi, irr: r.irr ?? Number.NaN, cumNet: r.cumNet };
}

/** Series for the chart, index = year (cum and nav have t = 0 at index 0). */
export interface ZrSeries {
  life: number;
  cum: number[];
  nav: number[];
  calls: number[];
  dists: number[];
}

export function zrSeries(r: FundResult): ZrSeries {
  return {
    life: r.rows.length,
    cum: cumulativeSeries(r.rows.map((x) => x.cumNet)),
    nav: cumulativeSeries(r.rows.map((x) => x.netNav)),
    calls: r.rows.map((x) => x.call),
    dists: r.rows.map((x) => x.lpDist),
  };
}

/** Chart size from the measured width: shorter on phones, compact variant a bit lower. */
export function zrLayout(width: number, compact = false): { height: number; margins: Margins } {
  const narrow = width < 560;
  const h = narrow ? width * 0.98 : width * (compact ? 0.4 : 0.36);
  return {
    height: Math.round(clamp(h, narrow ? 320 : 300, compact ? 360 : 400)),
    margins: { top: 34, right: narrow ? 10 : 16, bottom: 28, left: narrow ? 38 : 46 },
  };
}
