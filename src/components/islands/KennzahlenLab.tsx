/**
 * Kennzahlen-Labor (docs/MASTER_PROMPT.md §8.5, module 06) on the dark stage. Four tabs:
 * Timing (same multiple, IRR over the holding period), DPI · RVPI · TVPI (stacked bars of the
 * example fund), PME (KS-PME as a gauge against an example index) and Subscription Line (IRR up,
 * multiple down). Every number comes from src/lib/pm via src/lib/labs/kennzahlen.ts.
 *
 * Motion: sliders and drags follow instantly; a tab switch builds the chart (curve draws, bars
 * grow, needle sweeps) and a preset animates (dot slides, needle turns) – useTween, which jumps
 * on continuous input and under prefers-reduced-motion.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { kennzahlen as dict } from '@/i18n/dict/kennzahlen';
import { translator } from '@/i18n/types';
import {
  fmtMoney,
  fmtMoneyAuto,
  fmtMultiple,
  fmtNumber,
  fmtPct,
  fmtPp,
  fmtYear,
  fmtYears,
} from '@/lib/format';
import {
  areaPath,
  clamp,
  linePath,
  niceTicks,
  polylineAt,
  scaleLinear,
  type Point,
} from '@/lib/chart';
import { EXAMPLE_FUND, exampleFund, type FundRow, type MultiplesPoint } from '@/lib/pm';
import {
  arcPath,
  exampleMultiples,
  firstYearAtLeast,
  gaugeAngle,
  interimIrr,
  KZ_DEFAULTS,
  KZ_RANGES,
  LINE_PRESETS,
  matchLinePreset,
  matchRatePreset,
  matchTimingPreset,
  matchYearPreset,
  multiplesYMax,
  parseTab,
  pmeBreakEven,
  pmeModel,
  pmeSeries,
  polar,
  RATE_PRESETS,
  snap,
  staggered,
  subLine,
  subLineSeries,
  SUBLINE_DEAL,
  TIMING_BASE,
  TIMING_PRESETS,
  timingModel,
  timingYMax,
  YEAR_PRESETS,
  type KennzahlenTab,
} from '@/lib/labs/kennzahlen';
import { spreadLabels } from '@/lib/labs/kapitalstruktur';
import '@/styles/labs/kennzahlen.css';
import { tLab } from '@/components/lab/labText';

const t = translator(dict, 'de');

export interface KennzahlenLabProps {
  fullPage?: boolean;
  /** Initial tab: 'timing' | 'multiples' | 'pme' | 'subline' (default 'timing'). */
  tab?: string;
}

/* ---------- formatting (all via src/lib/format) ---------- */

const pct2 = (v: number) => fmtPct(v, 2);
const pct1 = (v: number) => fmtPct(v, 1);
const pctOpt = (v: number) => (Number.isFinite(v) ? fmtPct(v, 2) : '–');
const mult1 = (v: number) => fmtMultiple(v, 1);
const mult2 = (v: number) => fmtMultiple(v, 2);
const mult3 = (v: number) => fmtMultiple(v, 3);
const ratio3 = (v: number) => fmtNumber(v, 'de', { digits: 3 });
const pp2 = (v: number) => fmtPp(v, 2);
const multDelta = (v: number) => `${fmtNumber(v, 'de', { digits: 3, sign: true })}×`;
const money = (v: number) => fmtMoney(v);
const signed = (v: number) => fmtNumber(v, 'de', { sign: true });
const yearsText = (v: number) => fmtYears(v, Number.isInteger(v) ? 0 : 1);
const monthsText = (n: number) => (n === 1 ? t('kz.month', { n }) : t('kz.months', { n }));
/** Dative «nach 3 Jahren» (fmtYears gives the nominative «3 Jahre»). */
const yearsDat = (n: number) =>
  n === 1 ? t('kz.yearDat', { n: fmtNumber(n) }) : t('kz.yearsDat', { n: fmtNumber(n) });
const pp1 = (v: number) => fmtPp(v, 1);

/* ---------- small hooks ---------- */

/** False on the first render, true right after mount: lets a chart build up when it appears. */
function useArmed(): boolean {
  const [armed, setArmed] = useState(false);
  useEffect(() => setArmed(true), []);
  return armed;
}

/** Pointer (mouse, pen, touch) on an SVG → x in viewBox units; drags follow while a button is down. */
function chartPointer(
  svg: { current: SVGSVGElement | null },
  width: number,
  onX: (x: number) => void,
): { onPointerDown: (e: PointerEvent) => void; onPointerMove: (e: PointerEvent) => void } {
  const handle = (e: PointerEvent) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const el = svg.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    onX(((e.clientX - r.left) * width) / r.width);
  };
  return { onPointerDown: handle, onPointerMove: handle };
}

/** Approximate text width in px for the 11 px mono labels (collision checks only). */
const monoW = (s: string, size = 11) => s.length * size * 0.62;

/* ======================================================================================
 * Timing
 * ==================================================================================== */

function TimingChart(p: {
  multiple: number;
  years: number;
  rm: boolean;
  onYears: (y: number) => void;
}): JSX.Element {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const W = Math.max(280, Math.round(useElementWidth(wrap, 720)));
  const narrow = W < 520;
  const H = narrow ? 330 : 370;
  const armed = useArmed();
  const draw = useTween(armed ? 1 : 0, 900, p.rm);
  const yrs = useTween(p.years, 650, p.rm);

  const model = useMemo(() => timingModel(p.multiple, p.years), [p.multiple, p.years]);
  const isBase = Math.abs(p.multiple - KZ_DEFAULTS.multiple) < 1e-9;
  const ghost = useMemo(
    () => (isBase ? null : timingModel(KZ_DEFAULTS.multiple, p.years)),
    [isBase, p.years],
  );
  const yMax = timingYMax(p.multiple);
  const m = { l: 50, r: narrow ? 50 : 62, t: 30 };
  const plotB = H - 124;
  const sx = scaleLinear([0, KZ_RANGES.years.max], [m.l, W - m.r]);
  const sy = scaleLinear([0, yMax], [plotB, m.t]);
  const yTicks = niceTicks(0, yMax, 4);
  const xTicks = Array.from({ length: KZ_RANGES.years.max + 1 }, (_, i) => i).filter(
    (v) => !narrow || v % 2 === 0,
  );

  const pts: Point[] = model.xs.map((x, i) => [sx(x), sy(model.ys[i]!)]);
  const base: Point[] = pts.map(([x]) => [x, plotB]);
  const ghostPts: Point[] | null = ghost ? ghost.xs.map((x, i) => [sx(x), sy(ghost.ys[i]!)]) : null;

  // the dot: exactly on the drawn polyline, also while it slides between years
  const dx = sx(yrs);
  const dyVal = polylineAt(model.xs, model.ys, yrs);
  const dy = sy(dyVal);
  const pillText = `${t('kz.kpi.irr')} ${pct2(dyVal)}`;
  // the derivation under the value: IRR = Multiple^(1/Jahre) − 1, with the actual inputs
  const deriveText = t('kz.timing.derive', {
    m: fmtNumber(p.multiple, 'de', { digits: 2 }),
    n: fmtNumber(p.years),
  });
  const pillW = Math.max(monoW(pillText, 12), monoW(deriveText, 10.5)) + 20;
  const pillH = 42;
  const pillRight = dx + 12 + pillW <= W - 4;
  const pillX = pillRight ? dx + 12 : dx - 12 - pillW;
  const pillY = clamp(dy - 54, 2, plotB - pillH - 4);

  // end labels of the curve and the ghost, spread so they never overlap
  const endMain = sy(model.ys[model.ys.length - 1]!);
  const endGhost = ghost ? sy(ghost.ys[ghost.ys.length - 1]!) : null;
  const ends =
    endGhost === null
      ? [endMain]
      : endGhost < endMain
        ? spreadLabels([endGhost, endMain], 14, m.t + 4, plotB - 4).reverse()
        : spreadLabels([endMain, endGhost], 14, m.t + 4, plotB - 4);

  // cash strip: USD 100 in at year 0, multiple × 100 back at the exit
  const zero = H - 30;
  const k = 34 / (KZ_RANGES.multiple.max * TIMING_BASE);
  const inH = TIMING_BASE * k;
  const outH = model.proceeds * k;

  const label = t('kz.chart.timing', {
    multiple: mult2(p.multiple),
    years: fmtYears(p.years),
    irr: pct2(model.irr),
    first: fmtYears(1),
    irrFirst: pct2(model.points[0]!.irr),
    last: fmtYears(KZ_RANGES.years.max),
    irrLast: pct2(model.points[model.points.length - 1]!.irr),
    profit: money(model.profit),
    base: money(TIMING_BASE),
  });

  const pointer = chartPointer(svg, W, (x) =>
    p.onYears(clamp(Math.round(sx.invert(x)), KZ_RANGES.years.min, KZ_RANGES.years.max)),
  );

  return (
    <div class="kz-chart" ref={wrap}>
      <svg
        ref={svg}
        class="kz-svg kz-drag"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        data-irr={model.irr.toFixed(6)}
        {...pointer}
      >
        <defs>
          <linearGradient id="kz-irr-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="var(--dp-night-violet)" stop-opacity="0.32" />
            <stop offset="1" stop-color="var(--dp-night-violet)" stop-opacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((v) => (
          <g key={`y${v}`}>
            <line
              class={v === 0 ? 'zero-line' : 'grid-line'}
              x1={m.l}
              x2={W - m.r}
              y1={sy(v)}
              y2={sy(v)}
            />
            <text class="tick" x={m.l - 8} y={sy(v) + 4} text-anchor="end">
              {fmtPct(v, 0)}
            </text>
          </g>
        ))}
        {xTicks.map((v) => (
          <text
            key={`x${v}`}
            class={`tick ${v === p.years ? 'kz-tick-on' : ''}`}
            x={sx(v)}
            y={plotB + 18}
            text-anchor="middle"
          >
            {fmtNumber(v)}
          </text>
        ))}
        <text class="axis-label" x={W - m.r} y={plotB + 36} text-anchor="end">
          {t('kz.axis.years')}
        </text>
        <text class="axis-label" x={0} y={12} text-anchor="start">
          {t('kz.axis.irr')}
        </text>

        {ghostPts && <path class="kz-ghost" d={linePath(ghostPts)} />}
        <path class="kz-area" d={areaPath(pts, base)} opacity={draw} />
        <path
          class="kz-curve"
          d={linePath(pts)}
          pathLength={1}
          stroke-dasharray="1 1"
          stroke-dashoffset={1 - draw}
        />
        {model.points.map((q) => (
          <circle
            key={q.years}
            class="kz-node"
            cx={sx(q.years)}
            cy={sy(q.irr)}
            r={2.5}
            opacity={draw >= (q.years - 1) / 9 ? 1 : 0}
          />
        ))}
        <text class="kz-end" x={W - m.r + 8} y={ends[0]! + 4}>
          {mult2(p.multiple)}
        </text>
        {ghost && (
          <text class="kz-end is-ghost" x={W - m.r + 8} y={ends[1]! + 4}>
            {mult2(KZ_DEFAULTS.multiple)}
          </text>
        )}

        <g opacity={draw}>
          <line class="kz-drop" x1={dx} x2={dx} y1={dy} y2={plotB} />
          <line class="kz-drop" x1={m.l} x2={dx} y1={dy} y2={dy} />
          <circle class="kz-dot" cx={dx} cy={dy} r={6.5} />
          <g class="kz-pill">
            <rect x={pillX} y={pillY} width={pillW} height={pillH} rx={12} />
            <text x={pillX + pillW / 2} y={pillY + 17.5} text-anchor="middle">
              {pillText}
            </text>
            <text class="kz-pill-derive" x={pillX + pillW / 2} y={pillY + 33} text-anchor="middle">
              {deriveText}
            </text>
          </g>
        </g>

        <line class="kz-strip-zero" x1={sx(0) - 8} x2={W - m.r + 8} y1={zero} y2={zero} />
        <rect class="kz-flow-out" x={sx(0) - 6} y={zero} width={12} height={inH} rx={2} />
        <text class="kz-flow-label" x={sx(0) + 10} y={zero + inH + 6} text-anchor="start">
          {signed(-TIMING_BASE)}
        </text>
        <rect class="kz-flow-in" x={dx - 6} y={zero - outH} width={12} height={outH} rx={2} />
        <text class="kz-flow-label" x={dx} y={zero - outH - 6} text-anchor="middle">
          {signed(model.proceeds)}
        </text>
        <text class="axis-label" x={W - m.r} y={zero + 20} text-anchor="end">
          {`${t('kz.cash')} · ${money(TIMING_BASE)}`}
        </text>
      </svg>
    </div>
  );
}

/* ======================================================================================
 * DPI · RVPI · TVPI
 * ==================================================================================== */

function MultiplesChart(p: {
  series: MultiplesPoint[];
  year: number;
  rm: boolean;
  onYear: (y: number) => void;
}): JSX.Element {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const W = Math.max(280, Math.round(useElementWidth(wrap, 720)));
  const narrow = W < 520;
  const H = narrow ? 290 : 330;
  const armed = useArmed();
  const grow = useTween(armed ? 1 : 0, 1200, p.rm);
  const yr = useTween(p.year, 450, p.rm);

  const n = p.series.length;
  const m = { l: 46, r: 12, t: 14, b: 40 };
  const bandW = (W - m.l - m.r) / n;
  const barW = clamp(bandW * 0.58, 8, 40);
  const cx = (i: number) => m.l + bandW * (i + 0.5);
  const yMax = multiplesYMax(p.series);
  const sy = scaleLinear([0, yMax], [H - m.b, m.t]);
  const yTicks = niceTicks(0, yMax, 4);

  const g = p.series.map((_, i) => staggered(grow, i, n));
  const tv: Point[] = p.series.map((q, i) => [cx(i), sy(q.tvpi * g[i]!)]);
  const visible = tv.filter((_, i) => g[i]! > 0);

  const sel = p.series[p.year - 1]!;
  const si = p.year - 1;
  const gs = g[si]!;
  const bandX = m.l + bandW * (yr - 1);
  const lx = m.l + bandW * (yr - 0.5);
  const items = [
    {
      key: 'tvpi',
      // TVPI = DPI + RVPI, with the values of the selected year
      text: t('kz.sel.tvpi', {
        tvpi: mult2(sel.tvpi),
        dpi: fmtNumber(sel.dpi, 'de', { digits: 2 }),
        rvpi: fmtNumber(sel.rvpi, 'de', { digits: 2 }),
      }),
      y: sy(sel.tvpi * gs),
    },
    {
      key: 'rvpi',
      text: `${t('kz.kpi.rvpi')} ${mult2(sel.rvpi)}`,
      y: sy((sel.dpi + sel.rvpi / 2) * gs),
    },
    { key: 'dpi', text: `${t('kz.kpi.dpi')} ${mult2(sel.dpi)}`, y: sy((sel.dpi / 2) * gs) },
  ];
  const ys = spreadLabels(
    items.map((it) => it.y),
    16,
    m.t + 6,
    H - m.b - 6,
  );
  const lw = Math.max(...items.map((it) => monoW(it.text, 11.5))) + 16;
  const right = lx + barW / 2 + 10 + lw <= W - 2;
  const tx = right ? lx + barW / 2 + 10 : lx - barW / 2 - 10;

  const label = t('kz.chart.multiples', {
    year: fmtYear(p.year),
    dpi: mult2(sel.dpi),
    rvpi: mult2(sel.rvpi),
    tvpi: mult2(sel.tvpi),
    tvpiEnd: mult2(p.series[n - 1]!.tvpi),
  });

  const pointer = chartPointer(svg, W, (x) =>
    p.onYear(clamp(Math.floor((x - m.l) / bandW) + 1, 1, n)),
  );

  return (
    <div class="kz-chart" ref={wrap}>
      <ul class="kz-legend" aria-label={t('kz.legend')}>
        <li>
          <span class="kz-sw is-dpi" aria-hidden="true" />
          {t('kz.legend.dpi')}
        </li>
        <li>
          <span class="kz-sw is-rvpi" aria-hidden="true" />
          {t('kz.legend.rvpi')}
        </li>
        <li>
          <span class="kz-sw is-tvpi" aria-hidden="true" />
          {t('kz.legend.tvpi')}
        </li>
        <li>
          <span class="kz-sw is-one" aria-hidden="true" />
          {t('kz.legend.one', { one: mult1(1) })}
        </li>
      </ul>
      <svg
        ref={svg}
        class="kz-svg kz-drag"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        {...pointer}
      >
        <defs>
          <pattern
            id="kz-rvpi-hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" class="kz-hatch-bg" />
            <line x1="0" y1="0" x2="0" y2="6" class="kz-hatch-line" />
          </pattern>
        </defs>
        <rect
          class="kz-band"
          x={bandX}
          y={m.t - 6}
          width={bandW}
          height={H - m.b - m.t + 6}
          rx={8}
        />
        {yTicks.map((v) => (
          <g key={`y${v}`}>
            <line
              class={v === 0 ? 'zero-line' : 'grid-line'}
              x1={m.l}
              x2={W - m.r}
              y1={sy(v)}
              y2={sy(v)}
            />
            <text class="tick" x={m.l - 8} y={sy(v) + 4} text-anchor="end">
              {mult1(v)}
            </text>
          </g>
        ))}
        <line class="kz-one" x1={m.l} x2={W - m.r} y1={sy(1)} y2={sy(1)} />
        {p.series.map((q, i) => {
          const gi = g[i]!;
          const x = cx(i) - barW / 2;
          const yD = sy(q.dpi * gi);
          const yT = sy(q.tvpi * gi);
          const hD = sy(0) - yD;
          const gap = hD > 0.5 ? 2 : 0;
          const hR = Math.max(0, yD - yT - gap);
          return (
            <g key={q.t} class={q.t === p.year ? 'kz-bar is-on' : 'kz-bar'}>
              {hD > 0 && <rect class="kz-dpi" x={x} y={yD} width={barW} height={hD} rx={2} />}
              {hR > 0 && <rect class="kz-rvpi" x={x} y={yT} width={barW} height={hR} rx={2} />}
            </g>
          );
        })}
        {visible.length > 1 && <path class="kz-tvpi" d={linePath(visible)} />}
        {p.series.map((q, i) =>
          g[i]! > 0 ? (
            <circle
              key={`d${q.t}`}
              class={q.t === p.year ? 'kz-tvpi-dot is-on' : 'kz-tvpi-dot'}
              cx={tv[i]![0]}
              cy={tv[i]![1]}
              r={q.t === p.year ? 5 : 3}
            />
          ) : null,
        )}
        {p.series.map((q, i) => (
          <text
            key={`x${q.t}`}
            class={`tick ${q.t === p.year ? 'kz-tick-on' : ''}`}
            x={cx(i)}
            y={H - m.b + 18}
            text-anchor="middle"
          >
            {fmtNumber(q.t)}
          </text>
        ))}
        <text class="axis-label" x={W - m.r} y={H - 4} text-anchor="end">
          {t('kz.axis.fundYear')}
        </text>
        <g opacity={gs}>
          {items.map((it, i) => (
            <g key={it.key} class="kz-sel-label">
              <rect
                class={`kz-mini is-${it.key}`}
                x={right ? tx : tx - 8}
                y={ys[i]! - 4}
                width={8}
                height={8}
                rx={2}
              />
              <text
                x={right ? tx + 13 : tx - 13}
                y={ys[i]! + 4}
                text-anchor={right ? 'start' : 'end'}
              >
                {it.text}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

/* ======================================================================================
 * PME
 * ==================================================================================== */

function PmeView(p: {
  rows: readonly FundRow[];
  rate: number;
  rm: boolean;
  breakEven: number | null;
}): JSX.Element {
  const wrap = useRef<HTMLDivElement>(null);
  const W = Math.round(useElementWidth(wrap, 720));
  const wide = W >= 620;
  const armed = useArmed();
  const model = useMemo(() => pmeModel(p.rows, p.rate), [p.rows, p.rate]);
  const angle = gaugeAngle(model.pme);
  const shown = useTween(armed ? angle : -90, 1200, p.rm);
  const domain = useMemo(() => {
    const top = pmeModel(p.rows, KZ_RANGES.rate.max);
    return Math.max(top.fundValue, top.indexValue);
  }, [p.rows]);

  const cx = 180;
  const cy = 178;
  const R = 136;
  const ticks = [0.5, 0.75, 1, 1.25, 1.5];
  const over = model.pme >= 1;
  const verdict =
    Math.abs(model.pme - 1) < 0.0005
      ? t('kz.verdict.par')
      : over
        ? t('kz.verdict.over')
        : t('kz.verdict.under');
  const [mx, my] = polar(cx, cy, R, shown);
  const label = t('kz.chart.pme', {
    pme: ratio3(model.pme),
    rate: pct1(p.rate),
    verdict,
    breakEven: p.breakEven === null ? '–' : pct1(p.breakEven),
  });

  return (
    <div class={`kz-chart kz-pme ${wide ? 'is-wide' : ''}`} ref={wrap}>
      <svg class="kz-gauge" viewBox="0 0 360 254" role="img" aria-label={label}>
        <path class="kz-gauge-track" d={arcPath(cx, cy, R, -90, 90)} />
        <path class="kz-gauge-under" d={arcPath(cx, cy, R, -90, gaugeAngle(1))} />
        <path class="kz-gauge-over" d={arcPath(cx, cy, R, gaugeAngle(1), 90)} />
        {ticks.map((v) => {
          const a = gaugeAngle(v);
          const [x0, y0] = polar(cx, cy, R + 11, a);
          const [x1, y1] = polar(cx, cy, R + (v === 1 ? 20 : 16), a);
          const [tx, ty] = polar(cx, cy, R + 32, a);
          return (
            <g key={v}>
              <line
                class={v === 1 ? 'kz-gauge-tick is-one' : 'kz-gauge-tick'}
                x1={x0}
                y1={y0}
                x2={x1}
                y2={y1}
              />
              <text class="tick kz-gauge-num" x={tx} y={ty + 4} text-anchor="middle">
                {fmtNumber(v, 'de', { digits: 2 })}
              </text>
            </g>
          );
        })}
        <text class="kz-zone is-under" x={cx - R + 4} y={cy + 26} text-anchor="middle">
          {t('kz.gauge.under')}
        </text>
        <text class="kz-zone is-over" x={cx + R - 4} y={cy + 26} text-anchor="middle">
          {t('kz.gauge.over')}
        </text>
        <g transform={`rotate(${shown.toFixed(2)} ${cx} ${cy})`}>
          <line class="kz-needle" x1={cx} y1={cy + 14} x2={cx} y2={cy - R + 24} />
        </g>
        <circle class={`kz-gauge-mark ${over ? 'is-over' : 'is-under'}`} cx={mx} cy={my} r={7} />
        <circle class="kz-hub" cx={cx} cy={cy} r={8} />
        <text class="kz-gauge-cap" x={cx} y={cy + 33} text-anchor="middle">
          {t('kz.gauge.label')}
        </text>
        <text class="kz-gauge-value" x={cx} y={cy + 68} text-anchor="middle">
          {ratio3(model.pme)}
        </text>
      </svg>
      <div
        class="kz-cmp"
        role="img"
        aria-label={t('kz.chart.cmp', {
          fund: fmtMoneyAuto(model.fundValue),
          index: fmtMoneyAuto(model.indexValue),
        })}
      >
        <p class="kz-cmp-title">{t('kz.cmp.title')}</p>
        {[
          { key: 'fund', label: t('kz.cmp.fund'), v: model.fundValue },
          { key: 'index', label: t('kz.cmp.index'), v: model.indexValue },
        ].map((r) => (
          <div key={r.key} class={`kz-cmp-row is-${r.key}`}>
            <span class="kz-cmp-label">{r.label}</span>
            <span class="kz-cmp-val">{fmtMoneyAuto(r.v)}</span>
            <span class="kz-cmp-track" aria-hidden="true">
              <span
                class="kz-cmp-bar"
                style={{ width: `${((r.v / domain) * 100 * (armed ? 1 : 0)).toFixed(2)}%` }}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ======================================================================================
 * Subscription line
 * ==================================================================================== */

function SubLineChart(p: { delayMonths: number; cost: number; rm: boolean }): JSX.Element {
  const wrap = useRef<HTMLDivElement>(null);
  const W = Math.max(280, Math.round(useElementWidth(wrap, 720)));
  const stacked = W < 560;
  const armed = useArmed();
  const grow = useTween(armed ? 1 : 0, 800, p.rm);
  const r = subLine(p.delayMonths, p.cost);
  const [dShown, irrW, moicW] = useTween([p.delayMonths / 12, r.irrWith, r.moicWith], 600, p.rm);

  const m = { l: 34, r: 30 };
  const sx = scaleLinear([0, SUBLINE_DEAL.years], [m.l, W - m.r]);
  const laneA = 50;
  const laneB = 118;
  const axisY = 166;
  const top2 = 196;
  const panelW = stacked ? W : (W - 24) / 2;
  const panelH = 104;
  const H = top2 + (stacked ? panelH * 2 + 12 : panelH);

  const pill = (x: number, y: number, text: string, cls: string) => {
    const w = monoW(text, 11.5) + 16;
    const px = clamp(x - w / 2, 2, W - w - 2);
    return (
      <g class={`kz-flow ${cls}`}>
        <rect x={px} y={y - 12} width={w} height={24} rx={12} />
        <text x={px + w / 2} y={y + 4} text-anchor="middle">
          {text}
        </text>
      </g>
    );
  };
  const paid = r.paidIn * TIMING_BASE;
  const proceeds = SUBLINE_DEAL.multiple * TIMING_BASE;
  const xd = sx(dShown);
  const bridgeText = t('kz.bridge', { cost: pct1(p.cost) });
  const bridgeW = monoW(bridgeText, 10.5);

  const panels = [
    {
      key: 'irr',
      title: t('kz.panel.irr'),
      domain: 0.3,
      a: r.irrWithout,
      b: irrW,
      fa: pct2(r.irrWithout),
      fb: pct2(r.irrWith),
      delta: pp2(r.irrWith - r.irrWithout),
      tone: r.irrWith - r.irrWithout > 1e-9 ? 'good' : 'flat',
    },
    {
      key: 'moic',
      title: t('kz.panel.moic'),
      domain: SUBLINE_DEAL.multiple,
      a: r.moicWithout,
      b: moicW,
      fa: mult3(r.moicWithout),
      fb: mult3(r.moicWith),
      delta: multDelta(r.moicWith - r.moicWithout),
      tone: r.moicWith - r.moicWithout < -1e-9 ? 'bad' : 'flat',
    },
  ];

  const label = t('kz.chart.subline', {
    months: monthsText(p.delayMonths),
    cost: pct2(p.cost),
    irrWithout: pct2(r.irrWithout),
    irrWith: pct2(r.irrWith),
    moicWithout: mult3(r.moicWithout),
    moicWith: mult3(r.moicWith),
  });

  return (
    <div class="kz-chart" ref={wrap}>
      <svg class="kz-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <defs>
          <pattern
            id="kz-line-hatch"
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" class="kz-line-bg" />
            <line x1="0" y1="0" x2="0" y2="6" class="kz-line-stroke" />
          </pattern>
        </defs>
        {Array.from({ length: SUBLINE_DEAL.years + 1 }, (_, i) => i).map((v) => (
          <g key={`x${v}`}>
            <line class="grid-line" x1={sx(v)} x2={sx(v)} y1={laneA - 30} y2={axisY - 14} />
            <text class="tick" x={sx(v)} y={axisY} text-anchor="middle">
              {fmtNumber(v)}
            </text>
          </g>
        ))}
        <text class="axis-label" x={W - m.r} y={axisY + 16} text-anchor="end">
          {t('kz.axis.time')}
        </text>

        <text class="kz-lane-label" x={m.l - 20} y={laneA - 22}>
          {t('kz.lane.without')}
        </text>
        <line class="kz-lane" x1={sx(0)} x2={sx(SUBLINE_DEAL.years)} y1={laneA} y2={laneA} />
        <text
          class="kz-span"
          x={(sx(0) + sx(SUBLINE_DEAL.years)) / 2}
          y={laneA + 26}
          text-anchor="middle"
        >
          {t('kz.invested', { years: yearsText(SUBLINE_DEAL.years) })}
        </text>
        {pill(sx(0), laneA, signed(-TIMING_BASE), 'is-out')}
        {pill(sx(SUBLINE_DEAL.years), laneA, signed(proceeds), 'is-in')}

        <text class="kz-lane-label" x={m.l - 20} y={laneB - 22}>
          {t('kz.lane.with')}
        </text>
        <line class="kz-lane" x1={sx(0)} x2={sx(SUBLINE_DEAL.years)} y1={laneB} y2={laneB} />
        {dShown > 0.001 && (
          <g>
            <rect
              class="kz-line-band"
              x={sx(0)}
              y={laneB - 7}
              width={xd - sx(0)}
              height={14}
              rx={3}
            />
            {xd - sx(0) > 16 && (
              <text
                class="kz-line-text"
                x={Math.max((sx(0) + xd) / 2, bridgeW / 2 + 4)}
                y={laneB + 24}
                text-anchor="middle"
              >
                {bridgeText}
              </text>
            )}
          </g>
        )}
        <text
          class="kz-span"
          x={(xd + sx(SUBLINE_DEAL.years)) / 2}
          y={laneB + 26}
          text-anchor="middle"
        >
          {t('kz.invested', {
            years: yearsText(Number((SUBLINE_DEAL.years - p.delayMonths / 12).toFixed(2))),
          })}
        </text>
        {pill(
          xd,
          laneB,
          fmtNumber(-paid, 'de', { digits: Math.abs(paid - Math.round(paid)) < 0.005 ? 0 : 1 }),
          'is-out',
        )}
        {pill(sx(SUBLINE_DEAL.years), laneB, signed(proceeds), 'is-in')}

        {panels.map((pn, i) => {
          const ox = stacked ? 0 : i * (panelW + 24);
          const oy = top2 + (stacked ? i * (panelH + 12) : 0);
          const lab = 46;
          const valW = 74;
          const bx = ox + lab;
          const bw = Math.max(40, panelW - lab - valW);
          const sb = (v: number) => (clamp(v, 0, pn.domain) / pn.domain) * bw * grow;
          return (
            <g key={pn.key} class="kz-panel">
              <rect class="kz-panel-bg" x={ox} y={oy} width={panelW} height={panelH} rx={14} />
              <text class="kz-panel-title" x={ox + 14} y={oy + 22}>
                {pn.title}
              </text>
              <text
                class={`kz-delta is-${pn.tone}`}
                x={ox + panelW - 14}
                y={oy + 22}
                text-anchor="end"
              >
                {pn.delta}
              </text>
              {[
                { k: 'a', name: t('kz.bar.without'), v: pn.a, f: pn.fa },
                { k: 'b', name: t('kz.bar.with'), v: pn.b, f: pn.fb },
              ].map((row, j) => {
                const y = oy + 40 + j * 30;
                return (
                  <g key={row.k}>
                    <text class="kz-bar-name" x={ox + 14} y={y + 13}>
                      {row.name}
                    </text>
                    <rect class="kz-bar-track" x={bx} y={y} width={bw} height={18} rx={4} />
                    <rect
                      class={`kz-hbar is-${row.k} is-${pn.key}`}
                      x={bx}
                      y={y}
                      width={sb(row.v)}
                      height={18}
                      rx={4}
                    />
                    <text class="kz-bar-val" x={bx + bw + 8} y={y + 13}>
                      {row.f}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ======================================================================================
 * «So liest du das»: a short reading guide per tab in the control column
 * ==================================================================================== */

const READ_LINES = [1, 2, 3] as const;

function ReadCard({ tab }: { tab: KennzahlenTab }): JSX.Element {
  return (
    <aside class="kz-read" aria-label={t('kz.read.title')}>
      <p class="kz-read-title">{t('kz.read.title')}</p>
      <ul>
        {READ_LINES.map((n) => (
          <li key={n}>{t(`kz.read.${tab}.${n}`)}</li>
        ))}
      </ul>
    </aside>
  );
}

/* ======================================================================================
 * The lab
 * ==================================================================================== */

export default function KennzahlenLab(props: KennzahlenLabProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const [tab, setTab] = useState<KennzahlenTab>(() => parseTab(props.tab));
  const [multiple, setMultiple] = useState<number>(KZ_DEFAULTS.multiple);
  const [years, setYears] = useState<number>(KZ_DEFAULTS.years);
  const [year, setYear] = useState<number>(KZ_DEFAULTS.year);
  const [rate, setRate] = useState<number>(KZ_DEFAULTS.rate);
  const [delayMonths, setDelay] = useState<number>(KZ_DEFAULTS.delayMonths);
  const [cost, setCost] = useState<number>(KZ_DEFAULTS.cost);

  const rows = exampleFund().rows;
  const summary = exampleFund().summary;
  const series = useMemo(() => exampleMultiples(rows), [rows]);
  const breakEven = useMemo(() => pmeBreakEven(rows), [rows]);

  const tabs = (
    <Choice<KennzahlenTab>
      variant="segmented"
      label={t('kz.tabs')}
      value={tab}
      onChange={setTab}
      items={[
        { id: 'timing', label: t('kz.tab.timing') },
        { id: 'multiples', label: t('kz.tab.multiples') },
        { id: 'pme', label: t('kz.tab.pme') },
        { id: 'subline', label: t('kz.tab.subline') },
      ]}
    />
  );

  let eyebrow: string;
  let controls: JSX.Element;
  let chart: JSX.Element;
  let kpis: KpiDef[];
  let wys: JSX.Element;
  let table: JSX.Element;
  let extra: JSX.Element | undefined;

  if (tab === 'timing') {
    const model = timingModel(multiple, years);
    const first = model.points[0]!;
    const last = model.points[model.points.length - 1]!;
    eyebrow = t('kz.eyebrow.timing', { base: money(TIMING_BASE) });
    controls = (
      <>
        <Choice
          size="sm"
          label={t('kz.presets')}
          value={matchTimingPreset(multiple, years)}
          onChange={(id) => {
            const pr = TIMING_PRESETS.find((x) => x.id === id)!;
            setMultiple(pr.multiple);
            setYears(pr.years);
          }}
          items={TIMING_PRESETS.map((pr) => ({
            id: pr.id,
            label: t('kz.preset.timing', {
              multiple: mult1(pr.multiple),
              years: fmtYears(pr.years),
            }),
          }))}
        />
        <LabSlider
          id="kz-multiple"
          label={t('kz.multiple')}
          value={multiple}
          {...KZ_RANGES.multiple}
          valueText={mult1(multiple)}
          onInput={(v) => setMultiple(snap(v, KZ_RANGES.multiple))}
          base={KZ_DEFAULTS.multiple}
          baseText={mult1(KZ_DEFAULTS.multiple)}
          marks={[{ value: 1, label: tLab('lab.mark.capitalBack') }]}
        />
        <LabSlider
          id="kz-years"
          label={t('kz.years')}
          value={years}
          {...KZ_RANGES.years}
          valueText={fmtYears(years)}
          onInput={(v) => setYears(snap(v, KZ_RANGES.years))}
          base={KZ_DEFAULTS.years}
          baseText={fmtYears(KZ_DEFAULTS.years)}
        />
      </>
    );
    chart = <TimingChart multiple={multiple} years={years} rm={rm} onYears={setYears} />;
    kpis = [
      {
        id: 'irr',
        label: t('kz.kpi.irr'),
        value: model.irr,
        format: pct2,
        sub: t('kz.kpi.irrSub', { years: fmtYears(years) }),
        base: timingModel(KZ_DEFAULTS.multiple, KZ_DEFAULTS.years).irr,
        delta: pp1,
        better: 'up',
        spark: model.points.map((q) => q.irr),
      },
      {
        id: 'multiple',
        label: t('kz.kpi.multiple'),
        value: multiple,
        format: mult2,
        sub: t('kz.kpi.multipleSub'),
      },
      {
        id: 'profit',
        label: t('kz.kpi.profit'),
        value: model.profit,
        format: money,
        sub: t('kz.kpi.profitSub', { base: money(TIMING_BASE) }),
        base: timingModel(KZ_DEFAULTS.multiple, KZ_DEFAULTS.years).profit,
        better: 'up',
        tone: 'good',
      },
      {
        id: 'years',
        label: t('kz.kpi.years'),
        value: years,
        format: (v) => fmtYears(Math.round(v)),
        sub: t('kz.kpi.yearsSub'),
      },
    ];
    wys = (
      <>
        <p>
          {t('kz.wys.timing1', {
            multiple: mult2(multiple),
            years: yearsDat(years),
            irr: pct2(model.irr),
            first: yearsDat(first.years),
            irrFirst: pct2(first.irr),
            last: yearsDat(last.years),
            irrLast: pct2(last.irr),
          })}
        </p>
        <p>
          {t('kz.wys.timing2', { profit: money(model.profit), base: money(TIMING_BASE) })}{' '}
          {years <= 2 ? t('kz.wys.timingShort') : years >= 7 ? t('kz.wys.timingLong') : ''}
        </p>
      </>
    );
    table = (
      <table class="data-table">
        <caption>{t('kz.table.timing', { multiple: mult2(multiple) })}</caption>
        <thead>
          <tr>
            <th scope="col">{t('kz.col.years')}</th>
            <th scope="col">{t('kz.col.irr')}</th>
            <th scope="col">{t('kz.col.proceeds', { base: money(TIMING_BASE) })}</th>
          </tr>
        </thead>
        <tbody>
          {model.points.map((q) => (
            <tr key={q.years} class={q.years === years ? 'is-sel' : undefined}>
              <th scope="row">{fmtYears(q.years)}</th>
              <td>{pct2(q.irr)}</td>
              <td>{money(model.proceeds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else if (tab === 'multiples') {
    const sel = series[year - 1]!;
    const dpiYear = firstYearAtLeast(series, 'dpi', 1);
    const irrNow = interimIrr(rows, year);
    eyebrow = t('kz.eyebrow.multiples', { commitment: money(EXAMPLE_FUND.commitment) });
    controls = (
      <>
        <Choice
          size="sm"
          label={t('kz.presets')}
          value={matchYearPreset(year)}
          onChange={(id) => setYear(YEAR_PRESETS.find((x) => x.id === id)!.year)}
          items={YEAR_PRESETS.map((pr) => ({
            id: pr.id,
            label: t(`kz.preset.${pr.id}`, { year: fmtYear(pr.year, true) }),
          }))}
        />
        <LabSlider
          id="kz-year"
          label={t('kz.year')}
          value={year}
          min={1}
          max={series.length}
          step={1}
          valueText={fmtYear(year)}
          onInput={(v) => setYear(clamp(Math.round(v), 1, series.length))}
          base={KZ_DEFAULTS.year}
          baseText={fmtYear(KZ_DEFAULTS.year)}
        />
      </>
    );
    chart = <MultiplesChart series={series} year={year} rm={rm} onYear={setYear} />;
    kpis = [
      {
        id: 'dpi',
        label: t('kz.kpi.dpi'),
        value: sel.dpi,
        format: mult2,
        sub: t('kz.kpi.dpiSub'),
        tone: 'lp',
        spark: series.map((q) => q.dpi),
        main: false,
      },
      {
        id: 'rvpi',
        label: t('kz.kpi.rvpi'),
        value: sel.rvpi,
        format: mult2,
        sub: t('kz.kpi.rvpiSub'),
        spark: series.map((q) => q.rvpi),
      },
      {
        id: 'tvpi',
        label: t('kz.kpi.tvpi'),
        value: sel.tvpi,
        format: mult2,
        sub: t('kz.kpi.tvpiSub'),
        spark: series.map((q) => q.tvpi),
        main: true,
      },
      {
        id: 'irr',
        label: t('kz.kpi.irrInterim'),
        value: irrNow ?? Number.NaN,
        format: pctOpt,
        sub: t('kz.kpi.irrInterimSub', { year: fmtYear(year, true) }),
        tone: irrNow !== null && irrNow < 0 ? 'bad' : 'default',
      },
    ];
    wys = (
      <>
        <p>
          {t('kz.wys.mult1', {
            year: fmtYear(year),
            dpi: mult2(sel.dpi),
            rvpi: mult2(sel.rvpi),
            tvpi: mult2(sel.tvpi),
          })}
        </p>
        <p>
          {sel.dpi >= 1
            ? t('kz.wys.multAbove', { one: mult2(1) })
            : t('kz.wys.multBelow', {
                one: mult2(1),
                dpiYear: dpiYear === null ? '–' : fmtYear(dpiYear),
              })}{' '}
          {year <= 4 ? t('kz.wys.multEarly') : year === series.length ? t('kz.wys.multEnd') : ''}
        </p>
      </>
    );
    table = (
      <table class="data-table">
        <caption>{t('kz.table.multiples')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('kz.col.year')}</th>
            <th scope="col">{t('kz.kpi.dpi')}</th>
            <th scope="col">{t('kz.kpi.rvpi')}</th>
            <th scope="col">{t('kz.kpi.tvpi')}</th>
            <th scope="col">{t('kz.kpi.irrInterim')}</th>
          </tr>
        </thead>
        <tbody>
          {series.map((q) => {
            const ir = interimIrr(rows, q.t);
            return (
              <tr key={q.t} class={q.t === year ? 'is-sel' : undefined}>
                <th scope="row">{fmtYear(q.t)}</th>
                <td>{mult3(q.dpi)}</td>
                <td>{mult3(q.rvpi)}</td>
                <td>{mult3(q.tvpi)}</td>
                <td>{ir === null ? '–' : pct2(ir)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  } else if (tab === 'pme') {
    const model = pmeModel(rows, rate);
    const curve = pmeSeries(rows);
    const over = model.pme >= 1;
    eyebrow = t('kz.eyebrow.pme');
    controls = (
      <>
        <Choice
          size="sm"
          label={t('kz.presets')}
          value={matchRatePreset(rate)}
          onChange={(id) => setRate(RATE_PRESETS.find((x) => x.id === id)!.rate)}
          items={RATE_PRESETS.map((pr) => ({
            id: pr.id,
            label: t(`kz.preset.${pr.id}`, { rate: fmtPct(pr.rate, 0) }),
          }))}
        />
        <LabSlider
          id="kz-rate"
          label={t('kz.rate')}
          value={rate}
          {...KZ_RANGES.rate}
          valueText={pct1(rate)}
          onInput={(v) => setRate(snap(v, KZ_RANGES.rate))}
          base={KZ_DEFAULTS.rate}
          baseText={pct1(KZ_DEFAULTS.rate)}
          marks={breakEven === null ? [] : [{ value: breakEven, label: tLab('lab.mark.par') }]}
        />
      </>
    );
    chart = <PmeView rows={rows} rate={rate} rm={rm} breakEven={breakEven} />;
    kpis = [
      {
        id: 'pme',
        label: t('kz.kpi.pme'),
        value: model.pme,
        format: ratio3,
        sub: over ? t('kz.kpi.pmeOver') : t('kz.kpi.pmeUnder'),
        tone: over ? 'good' : 'bad',
        base: pmeModel(rows, KZ_DEFAULTS.rate).pme,
        better: 'up',
        spark: curve.map((q) => q.pme),
      },
      {
        id: 'rate',
        label: t('kz.kpi.rate'),
        value: rate,
        format: pct1,
        sub: t('kz.kpi.rateSub'),
      },
      {
        id: 'netIrr',
        label: t('kz.kpi.netIrr'),
        value: summary.netIrr ?? Number.NaN,
        format: pctOpt,
        sub: t('kz.kpi.netIrrSub'),
      },
      {
        id: 'breakEven',
        label: t('kz.kpi.breakEven'),
        value: breakEven ?? Number.NaN,
        format: (v) => (Number.isFinite(v) ? pct1(v) : '–'),
        sub: t('kz.kpi.breakEvenSub'),
      },
    ];
    const vars = {
      index: fmtMoneyAuto(model.indexValue),
      fund: fmtMoneyAuto(model.fundValue),
    };
    wys = (
      <>
        <p>{t('kz.wys.pme1', { rate: pct1(rate), pme: ratio3(model.pme) })}</p>
        <p>{over ? t('kz.wys.pmeOver', vars) : t('kz.wys.pmeUnder', vars)}</p>
        <p>
          {t('kz.wys.pme3', {
            breakEven: breakEven === null ? '–' : pct1(breakEven),
            irr: pctOpt(summary.netIrr ?? Number.NaN),
          })}
        </p>
      </>
    );
    extra = (
      <details class="kz-details">
        <summary>{t('kz.da.summary')}</summary>
        <p>
          {model.directAlpha === null
            ? t('kz.da.none')
            : t('kz.da.text', { alpha: fmtPct(model.directAlpha, 2, true) })}
        </p>
      </details>
    );
    table = (
      <table class="data-table">
        <caption>{t('kz.table.pme')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('kz.col.rate')}</th>
            <th scope="col">{t('kz.col.pme')}</th>
            <th scope="col">{t('kz.col.verdict')}</th>
          </tr>
        </thead>
        <tbody>
          {curve.map((q) => (
            <tr key={q.rate} class={Math.abs(q.rate - rate) < 1e-9 ? 'is-sel' : undefined}>
              <th scope="row">{fmtPct(q.rate, 0)}</th>
              <td>{ratio3(q.pme)}</td>
              <td>{q.pme >= 1 ? t('kz.gauge.over') : t('kz.gauge.under')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    const r = subLine(delayMonths, cost);
    const curve = subLineSeries(cost);
    eyebrow = t('kz.eyebrow.subline', {
      multiple: mult2(SUBLINE_DEAL.multiple),
      years: yearsDat(SUBLINE_DEAL.years),
    });
    controls = (
      <>
        <Choice
          size="sm"
          label={t('kz.presets')}
          value={matchLinePreset(delayMonths, cost)}
          onChange={(id) => {
            const pr = LINE_PRESETS.find((x) => x.id === id)!;
            setDelay(pr.delayMonths);
            if (pr.delayMonths > 0) setCost(pr.cost);
          }}
          items={LINE_PRESETS.map((pr) => ({
            id: pr.id,
            label:
              pr.delayMonths === 0
                ? t('kz.preset.none')
                : t('kz.preset.line', {
                    months: monthsText(pr.delayMonths),
                    cost: fmtPct(pr.cost, 0),
                  }),
          }))}
        />
        <LabSlider
          id="kz-delay"
          label={t('kz.delay')}
          value={delayMonths}
          {...KZ_RANGES.delayMonths}
          valueText={monthsText(delayMonths)}
          onInput={(v) => setDelay(snap(v, KZ_RANGES.delayMonths))}
          base={KZ_DEFAULTS.delayMonths}
          baseText={monthsText(KZ_DEFAULTS.delayMonths)}
        />
        <LabSlider
          id="kz-cost"
          label={t('kz.cost')}
          value={cost}
          {...KZ_RANGES.cost}
          valueText={pct2(cost)}
          onInput={(v) => setCost(snap(v, KZ_RANGES.cost))}
          base={KZ_DEFAULTS.cost}
          baseText={pct2(KZ_DEFAULTS.cost)}
        />
      </>
    );
    chart = <SubLineChart delayMonths={delayMonths} cost={cost} rm={rm} />;
    kpis = [
      {
        id: 'irrWith',
        label: t('kz.kpi.irrWith'),
        value: r.irrWith,
        format: pct2,
        sub: t('kz.kpi.withoutSub', { v: pct2(r.irrWithout) }),
        spark: curve.map((q) => q.irrWith),
      },
      {
        id: 'moicWith',
        label: t('kz.kpi.moicWith'),
        value: r.moicWith,
        format: mult3,
        sub: t('kz.kpi.withoutSub', { v: mult3(r.moicWithout) }),
        spark: curve.map((q) => q.moicWith),
      },
      {
        id: 'irrDelta',
        label: t('kz.kpi.irrDelta'),
        value: r.irrWith - r.irrWithout,
        format: pp1,
        sub: t('kz.kpi.deltaSub'),
        tone: 'good',
      },
      {
        id: 'moicDelta',
        label: t('kz.kpi.moicDelta'),
        value: r.moicWith - r.moicWithout,
        format: multDelta,
        sub: t('kz.kpi.deltaSub'),
        tone: 'bad',
      },
    ];
    wys =
      delayMonths === 0 ? (
        <p>{t('kz.wys.lineNone', { irr: pct2(r.irrWithout), moic: mult3(r.moicWithout) })}</p>
      ) : (
        <>
          <p>
            {t('kz.wys.line1', {
              months: monthsText(delayMonths),
              irrWithout: pct2(r.irrWithout),
              irrWith: pct2(r.irrWith),
            })}
          </p>
          <p>
            {t('kz.wys.line2', {
              moicWithout: mult3(r.moicWithout),
              moicWith: mult3(r.moicWith),
              cost: pct2(cost),
            })}
          </p>
          <p>{t('kz.wys.line3')}</p>
        </>
      );
    table = (
      <table class="data-table">
        <caption>{t('kz.table.subline', { cost: pct2(cost) })}</caption>
        <thead>
          <tr>
            <th scope="col">{t('kz.col.delay')}</th>
            <th scope="col">{t('kz.col.irrWith')}</th>
            <th scope="col">{t('kz.col.moicWith')}</th>
            <th scope="col">{t('kz.col.paidIn', { base: money(TIMING_BASE) })}</th>
          </tr>
        </thead>
        <tbody>
          {curve
            .filter((q) => q.months % 3 === 0 || q.months === delayMonths)
            .map((q) => {
              const x = subLine(q.months, cost);
              return (
                <tr key={q.months} class={q.months === delayMonths ? 'is-sel' : undefined}>
                  <th scope="row">{monthsText(q.months)}</th>
                  <td>{pct2(q.irrWith)}</td>
                  <td>{mult3(q.moicWith)}</td>
                  <td>{fmtNumber(x.paidIn * TIMING_BASE, 'de', { digits: 2 })}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
    );
  }

  return (
    <LabShell
      id="kennzahlen"
      family="rendite"
      title={t('kz.title')}
      eyebrow={eyebrow}
      scenarios={tabs}
      controls={
        <div class="kz-controls" key={tab}>
          {controls}
          <ReadCard tab={tab} />
        </div>
      }
      chart={<div key={tab}>{chart}</div>}
      kpis={<KpiRow key={tab} items={kpis} label={t(`kz.tab.${tab}`)} />}
      extra={extra}
      whatYouSee={wys}
      table={table}
      fullPage={props.fullPage}
    />
  );
}
