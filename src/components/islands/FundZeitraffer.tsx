/**
 * Fund-Zeitraffer (docs/MASTER_PROMPT.md §8.1, design docs/design/A-Start.dc.html): the light hero
 * card on the home page and in module 03, section 1. Twelve years of the example fund from
 * `exampleFund()`: calls down (orange), distributions up (blue), net NAV as a light area, the
 * J-curve as a black line that grows while the scrubber moves; the future is dimmed and dashed.
 *
 * Interaction: phase pills, a year slider (arrow keys), a tap on a year column, dragging on the
 * chart, and Play (12 years in 10 seconds, pause and resume). Reduced motion: no animation, Play
 * jumps straight to the last year.
 */
import type { JSX, TargetedPointerEvent } from 'preact';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import { Ticker } from '@/components/lab/Ticker';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { frameDelta } from '@/lib/anim';
import { areaPath, linePath, scaleLinear, type Point } from '@/lib/chart';
import { fmtMoney, fmtMultiple, fmtNumber, fmtPct, fmtYear, fmtYears } from '@/lib/format';
import { EXAMPLE_FUND, EXAMPLE_VINTAGE, exampleFund } from '@/lib/pm';
import {
  axisMio,
  columnBar,
  fmtPctAuto,
  fmtSignedMoney,
  monoWidth,
  monotoneSample,
  padBelow,
  partialLine,
  placeLabel,
  plotArea,
  tailLine,
  valueAxis,
  yAt,
  yearAtX,
  yearEndAtX,
  yearScale,
  yearTicks,
  zeroCrossing,
  type Box,
} from '@/lib/labs/fundchart';
import {
  ZR_PLAY_MS,
  ZR_START_YEAR,
  activeYear,
  advance,
  nextPlayState,
  phaseOf,
  playStart,
  zrKpis,
  zrLayout,
  zrPhases,
  zrSeries,
  type Phase,
  type PlayState,
} from '@/lib/labs/zeitraffer';
import { zeitraffer as dict } from '@/i18n/dict/zeitraffer';
import { translator } from '@/i18n/types';
import '@/styles/labs/zeitraffer.css';

const t = translator(dict, 'de');

export interface FundZeitrafferProps {
  /** Compact variant inside module text: a bit smaller, no hero shadow. */
  compact?: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

const PHASE_LABEL = {
  calls: 'zr.phase.calls',
  trough: 'zr.phase.trough',
  exits: 'zr.phase.exits',
  balance: 'zr.phase.balance',
} as const;

function phaseTexts(p: Phase, r: ReturnType<typeof exampleFund>): { title: string; text: string } {
  const s = r.summary;
  switch (p.id) {
    case 'calls':
      return {
        title: t('zr.p.calls.title'),
        text: t('zr.p.calls.text', {
          year: fmtYear(p.to),
          paid: fmtMoney(r.rows[p.to - 1]?.pic ?? 0),
        }),
      };
    case 'trough':
      return {
        title: t('zr.p.trough.title'),
        text: t('zr.p.trough.text', {
          year: fmtYear(s.trough.year),
          value: fmtSignedMoney(s.trough.value),
        }),
      };
    case 'exits':
      return {
        title: t('zr.p.exits.title'),
        text: t('zr.p.exits.text', { year: fmtYear(s.breakEvenYear ?? p.to) }),
      };
    default:
      return {
        title: t('zr.p.balance.title'),
        text: t('zr.p.balance.text', {
          perDollar: fmtMoney(s.netTvpi, 'USD', 2),
          tvpi: fmtMultiple(s.netTvpi),
          irr: fmtPct(s.netIrr ?? 0),
        }),
      };
  }
}

const fmtIrr = (v: number) => (Number.isFinite(v) ? fmtPct(v) : t('zr.na'));

export default function FundZeitraffer({ compact = false }: FundZeitrafferProps): JSX.Element {
  const r = exampleFund();
  const life = r.rows.length;
  const series = useMemo(() => zrSeries(r), [r]);
  const phases = useMemo(() => zrPhases(r), [r]);
  const cumPts = useMemo(() => monotoneSample(series.cum, 16), [series]);
  const navPts = useMemo(() => monotoneSample(series.nav, 16), [series]);
  const axis = useMemo(
    () =>
      valueAxis([...series.cum, ...series.nav, ...series.calls.map((c) => -c), ...series.dists], 4),
    [series],
  );

  const uid = useId();
  const sliderId = `zr-year-${uid}`;
  const hintId = `zr-hint-${uid}`;
  const rm = usePrefersReducedMotion();
  const [pos, setPos] = useState<number>(ZR_START_YEAR);
  const [play, setPlay] = useState<PlayState>('idle');
  const [hover, setHover] = useState<number | null>(null);
  // the scrubber glides on a phase or column jump; slider, drag and playback follow at once
  const shown = useTween(pos, 700, rm || play === 'playing');

  const year = activeYear(pos, life);
  const shownYear = activeYear(shown, life);
  const k = zrKpis(r.rows, year);
  const phase = phaseOf(year, phases);
  const text = phaseTexts(phase, r);

  // playback loop: 12 years in ZR_PLAY_MS
  useEffect(() => {
    if (play !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = frameDelta(now, last, 100);
      last = now;
      setPos((p) => advance(p, dt, life, ZR_PLAY_MS));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [play, life]);

  useEffect(() => {
    if (play === 'playing' && pos >= life) setPlay(nextPlayState(play, 'end'));
  }, [play, pos, life]);

  const seek = (y: number) => {
    setPlay((s) => nextPlayState(s, 'seek'));
    setPos(y);
  };

  const onPlay = () => {
    if (rm) {
      setPlay('idle');
      setPos(life);
      return;
    }
    if (play === 'playing') {
      setPlay(nextPlayState(play, 'toggle'));
      return;
    }
    setPos(playStart(play, pos));
    setPlay(nextPlayState(play, 'toggle'));
  };

  // chart geometry from the measured width (1 SVG unit = 1 CSS pixel, text stays 11 px)
  const wrapRef = useRef<HTMLDivElement>(null);
  const width = Math.max(280, Math.round(useElementWidth(wrapRef, 1000)));
  const narrow = width < 560;
  const { height, margins } = zrLayout(width, compact);
  const area = plotArea(width, height, margins);
  const sx = yearScale(life, area);
  // trough label: one line on wide charts, two on phones; the domain leaves room for it below
  const s = r.summary;
  const trYear = fmtYear(s.trough.year, true);
  const trLines = narrow
    ? [t('zr.troughShort', { year: trYear }), fmtSignedMoney(s.trough.value)]
    : [t('zr.trough', { year: trYear, value: fmtSignedMoney(s.trough.value) })];
  const lo = padBelow(axis.lo, axis.hi, s.trough.value, 8 + trLines.length * 13, area.y1 - area.y0);
  const sy = scaleLinear([lo, axis.hi], [area.y1, area.y0]);
  const px = (pts: Point[]): Point[] => pts.map(([x, y]) => [sx(x), sy(y)]);

  const xNow = sx(shown);
  const curvePx = px(cumPts);
  const pastD = linePath(px(partialLine(cumPts, shown)));
  const futureD = linePath(px(tailLine(cumPts, shown)));
  const navD = areaPath(px(navPts), px(navPts.map(([x]) => [x, 0])));
  const dotY = sy(yAt(cumPts, shown));

  // scrubber pill
  const pillText = fmtYear(shownYear, true);
  const pillW = monoWidth(pillText, 12) + 20;
  const pillX = Math.min(Math.max(0, xNow - pillW / 2), width - pillW);

  // markers: trough on the curve, break-even where the curve crosses zero
  const trX = sx(s.trough.year);
  const trY = sy(s.trough.value);
  const beData = zeroCrossing(cumPts);
  const beX = beData === null ? null : sx(beData);
  const labelArea = { ...area, y1: area.y1 + 2 };
  const trW = Math.max(...trLines.map((l) => monoWidth(l, 11)));
  const trLabel = placeLabel({
    ax: trX,
    ay: trY,
    w: trW,
    h: trLines.length * 13,
    area: labelArea,
    avoidLine: curvePx,
    prefer: 'below',
  });
  const beText = t('zr.breakEven', { year: fmtYear(s.breakEvenYear ?? life, true) });
  const beLabel =
    beX === null
      ? null
      : placeLabel({
          ax: beX,
          ay: sy(0),
          w: monoWidth(beText, 11),
          h: 13,
          area: labelArea,
          avoid: [trLabel.box] as Box[],
          avoidLine: curvePx,
          prefer: 'below',
        });

  // pointer: tap a column = jump to that year; drag = scrub along the year ends
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const toSvgX = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    return rect && rect.width > 0 ? ((clientX - rect.left) / rect.width) * width : 0;
  };
  const onPointerDown = (e: TargetedPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: TargetedPointerEvent<SVGSVGElement>) => {
    const x = toSvgX(e.clientX);
    if (e.pointerType === 'mouse')
      setHover(x >= area.x0 && x <= area.x1 ? yearAtX(x, sx, life) : null);
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 4) return;
    d.moved = true;
    seek(Math.max(1, yearEndAtX(x, sx, life)));
  };
  const onPointerUp = (e: TargetedPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    const x = toSvgX(e.clientX);
    if (x >= area.x0 - 4 && x <= area.x1 + 4) seek(yearAtX(x, sx, life));
  };

  const aria = t('zr.aria', {
    life,
    troughYear: fmtYear(s.trough.year),
    troughValue: fmtSignedMoney(s.trough.value),
    beYear: fmtYear(s.breakEvenYear ?? life),
    tvpi: fmtMultiple(s.netTvpi),
    year: fmtYear(shownYear),
    cum: fmtSignedMoney(r.rows[shownYear - 1]!.cumNet, true),
  });

  const playLabel =
    play === 'playing' ? t('zr.pause') : play === 'paused' ? t('zr.resume') : t('zr.play');
  const sliderPct = ((year - 1) / Math.max(1, life - 1)) * 100;
  const xTicks = yearTicks(life, area.x1 - area.x0, 30);
  const rc = EXAMPLE_FUND.rc;

  return (
    <section
      class={`zr ${compact ? 'card is-compact' : 'card-hero'}`}
      aria-label={t('zr.title')}
      data-play={play}
    >
      <div class="zr-top">
        <div class="zr-phases" role="group" aria-label={t('zr.phases')}>
          {phases.map((p, i) => (
            <button
              key={p.id}
              type="button"
              class="zr-phase"
              aria-pressed={phase.id === p.id}
              data-phase={p.id}
              onClick={() => seek(p.jump)}
            >
              <span class="zr-phase-n" aria-hidden="true">
                {i + 1}
              </span>
              <span>{t(PHASE_LABEL[p.id])}</span>
              <span class="zr-phase-range">{t('zr.phaseRange', { from: p.from, to: p.to })}</span>
            </button>
          ))}
        </div>
        <p class="zr-eyebrow">
          {t('zr.eyebrow', {
            fund: t('zr.fund'),
            vintage: fmtNumber(EXAMPLE_VINTAGE, 'de', { group: false }),
            commitment: fmtMoney(EXAMPLE_FUND.commitment),
          })}
        </p>
      </div>

      <dl class="zr-kpis" aria-label={t('zr.kpis')}>
        <div class="zr-kpi is-main" data-kpi="year">
          <dt>{t('zr.kpi.year')}</dt>
          <dd>
            <Ticker
              value={year}
              format={(v) => t('zr.yearOf', { year: pad2(Math.round(v)), life: pad2(life) })}
            />
          </dd>
        </div>
        <div class="zr-kpi" data-kpi="dpi">
          <dt>{t('zr.kpi.dpi')}</dt>
          <dd>
            <Ticker value={k.dpi} format={(v) => fmtMultiple(v)} />
          </dd>
        </div>
        <div class="zr-kpi" data-kpi="tvpi">
          <dt>{t('zr.kpi.tvpi')}</dt>
          <dd>
            <Ticker value={k.tvpi} format={(v) => fmtMultiple(v)} />
          </dd>
        </div>
        <div class="zr-kpi" data-kpi="irr">
          <dt>{t('zr.kpi.irr')}</dt>
          <dd>
            <Ticker value={k.irr} format={fmtIrr} />
          </dd>
        </div>
        <div class={`zr-kpi ${k.cumNet < 0 ? 'is-neg' : 'is-pos'}`} data-kpi="cum">
          <dt>{t('zr.kpi.cum')}</dt>
          <dd>
            <Ticker value={k.cumNet} format={(v) => fmtSignedMoney(v, true)} />
          </dd>
        </div>
      </dl>

      <ul class="zr-legend" aria-label={t('zr.legend')}>
        <li>
          <span class="zr-sw zr-sw-call" aria-hidden="true" />
          {t('zr.legend.calls')}
        </li>
        <li>
          <span class="zr-sw zr-sw-dist" aria-hidden="true" />
          {t('zr.legend.dists')}
        </li>
        <li>
          <span class="zr-sw zr-sw-line" aria-hidden="true" />
          {t('zr.legend.jcurve')}
        </li>
        <li>
          <span class="zr-sw zr-sw-nav" aria-hidden="true" />
          {t('zr.legend.nav')}
        </li>
        <li>
          <span class="zr-sw zr-sw-future" aria-hidden="true" />
          {t('zr.legend.future')}
        </li>
      </ul>

      <div class="zr-chart blueprint">
        <div ref={wrapRef} class="zr-chart-inner">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            role="img"
            aria-label={aria}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onPointerLeave={() => setHover(null)}
          >
            {/* grid and value axis */}
            <g aria-hidden="true">
              {axis.ticks.map((v) => (
                <g key={v}>
                  <line
                    class={v === 0 ? 'zr-zero' : 'zr-grid'}
                    x1={area.x0}
                    x2={area.x1}
                    y1={sy(v)}
                    y2={sy(v)}
                  />
                  <text class="zr-tick" x={area.x0 - 8} y={sy(v) + 4} text-anchor="end">
                    {axisMio(v, axis.step)}
                  </text>
                </g>
              ))}
              <text class="zr-unit" x={area.x0 + 6} y={area.y0 + 13}>
                {t('zr.unit')}
              </text>
            </g>

            {hover !== null && (
              <rect
                class="zr-hover"
                x={sx(hover - 1)}
                y={area.y0}
                width={sx(1) - sx(0)}
                height={area.y1 - area.y0}
              />
            )}

            {/* net NAV, calls and distributions */}
            <path class="zr-nav" d={navD} />
            <g class="zr-bars-call">
              {series.calls.map((c, i) => {
                const b = columnBar(i + 1, -c, sx, sy, 0.5, 34);
                return <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={2} />;
              })}
            </g>
            <g class="zr-bars-dist">
              {series.dists.map((d, i) => {
                const b = columnBar(i + 1, d, sx, sy, 0.5, 34);
                return <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={2} />;
              })}
            </g>

            {/* the future: dimmed, the J-curve dashed */}
            {xNow < area.x1 && (
              <rect
                class="zr-future"
                x={xNow}
                y={area.y0 - 2}
                width={area.x1 - xNow + margins.right}
                height={area.y1 - area.y0 + 4}
              />
            )}
            <path class="zr-curve-future" d={futureD} />
            <path class="zr-curve" d={pastD} />

            <line class="zr-scrub-line" x1={xNow} x2={xNow} y1={26} y2={area.y1} />

            {/* trough and break-even */}
            <g class={`zr-mark ${s.trough.year > shown + 1e-6 ? 'is-future' : ''}`}>
              <circle class="zr-mark-dot" cx={trX} cy={trY} r={4.5} />
              <text class="zr-mark-label" x={trLabel.x} y={trLabel.y} text-anchor={trLabel.anchor}>
                {trLines.map((l, i) => (
                  <tspan key={i} x={trLabel.x} dy={i === 0 ? 0 : 13}>
                    {l}
                  </tspan>
                ))}
              </text>
            </g>
            {beX !== null && beLabel && (
              <g class={`zr-mark zr-be ${beData! > shown + 1e-6 ? 'is-future' : ''}`}>
                <circle class="zr-be-dot" cx={beX} cy={sy(0)} r={4.5} />
                <text class="zr-be-label" x={beLabel.x} y={beLabel.y} text-anchor={beLabel.anchor}>
                  {beText}
                </text>
              </g>
            )}

            {/* year axis */}
            <g aria-hidden="true">
              {xTicks.map((y) => (
                <text
                  key={y}
                  class={`zr-xlabel ${y === shownYear ? 'is-current' : ''}`}
                  x={sx(y)}
                  y={area.y1 + 19}
                  text-anchor="middle"
                >
                  {fmtYear(y, true)}
                </text>
              ))}
            </g>

            {/* scrubber dot and year pill (on top) */}
            <g class="zr-scrub" aria-hidden="true">
              <circle cx={xNow} cy={dotY} r={7} />
              <rect x={pillX} y={3} width={pillW} height={22} rx={11} />
              <text x={pillX + pillW / 2} y={18.5} text-anchor="middle">
                {pillText}
              </text>
            </g>
          </svg>
        </div>
      </div>

      <div class="zr-controls">
        <button
          type="button"
          class="btn btn-dark zr-play"
          onClick={onPlay}
          aria-describedby={hintId}
          data-state={play}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            {play === 'playing' ? (
              <path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" />
            ) : (
              <path d="M3 1.5v11l9.5-5.5z" fill="currentColor" />
            )}
          </svg>
          <span>{playLabel}</span>
        </button>
        <div class="zr-slider">
          <div class="zr-slider-head">
            <label for={sliderId} class="zr-slider-label">
              {t('zr.slider')}
            </label>
            <span id={hintId} class="zr-play-hint">
              {t('zr.playHint', { life, sec: fmtNumber(ZR_PLAY_MS / 1000) })}
            </span>
          </div>
          <input
            id={sliderId}
            class="zr-range"
            type="range"
            min={1}
            max={life}
            step={1}
            value={year}
            aria-valuetext={t('zr.sliderValue', { year: fmtYear(year), life })}
            style={{ '--fill': `${sliderPct}%` }}
            onInput={(e) => seek(Number((e.currentTarget as HTMLInputElement).value))}
          />
        </div>
      </div>

      <div class="zr-bottom">
        <div class="zr-phase-text" aria-live="polite">
          <p class="zr-phase-title">{text.title}</p>
          <p class="zr-phase-body">{text.text}</p>
        </div>
        <details class="disclosure zr-formulas">
          <summary>{t('zr.formulas')}</summary>
          <div class="disclosure-body zr-formula-body">
            <p class="zr-formula math">
              <span class="zr-fw">{t('zr.f.call')}</span>
              <sub>
                <var>t</var>
              </sub>
              {' = '}
              <var>RC</var>
              <sub>
                <var>t</var>
              </sub>
              {' × '}
              <span class="zr-fw">{t('zr.f.open')}</span>
            </p>
            <p class="zr-formula math">
              <span class="zr-fw">{t('zr.f.dist')}</span>
              <sub>
                <var>t</var>
              </sub>
              {' = ('}
              <var>t</var>
              {' / '}
              <var>L</var>
              {')'}
              <sup>
                <var>B</var>
              </sup>
              {' × '}
              {'NAV'}
              <sub>
                <var>t</var>−1
              </sub>
              {' × (1 + '}
              <var>G</var>
              {')'}
            </p>
            <p class="zr-formula math">
              {'NAV'}
              <sub>
                <var>t</var>
              </sub>
              {' = '}
              {'NAV'}
              <sub>
                <var>t</var>−1
              </sub>
              {' × (1 + '}
              <var>G</var>
              {') + '}
              <span class="zr-fw">{t('zr.f.invest')}</span>
              <sub>
                <var>t</var>
              </sub>
              {' − '}
              <span class="zr-fw">{t('zr.f.dist')}</span>
              <sub>
                <var>t</var>
              </sub>
            </p>
            <p class="zr-formula-legend">
              {t('zr.f.legend', {
                rc: [rc[0]!, rc[1]!, rc[2]!].map((x) => fmtPctAuto(x)).join(' · '),
                life: fmtYears(life),
                bow: fmtNumber(EXAMPLE_FUND.bow, 'de', { digits: 1 }),
                growth: fmtPct(EXAMPLE_FUND.growth),
              })}
            </p>
            <p class="zr-formula-legend">{t('zr.f.note')}</p>
          </div>
        </details>
      </div>

      <details class="disclosure zr-table">
        <summary>{t('zr.table')}</summary>
        <div class="disclosure-body">
          <div class="scroll-frame" tabIndex={0} role="region" aria-label={t('zr.tableScroll')}>
            <table class="data-table">
              <caption class="zr-caption">
                {t('zr.caption', { commitment: fmtMoney(EXAMPLE_FUND.commitment) })}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{t('zr.th.year')}</th>
                  <th scope="col">{t('zr.th.call')}</th>
                  <th scope="col">{t('zr.th.fee')}</th>
                  <th scope="col">{t('zr.th.dist')}</th>
                  <th scope="col">{t('zr.th.nav')}</th>
                  <th scope="col">{t('zr.th.cum')}</th>
                  <th scope="col">{t('zr.th.dpi')}</th>
                  <th scope="col">{t('zr.th.tvpi')}</th>
                  <th scope="col">{t('zr.th.irr')}</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row) => (
                  <tr key={row.t} class={row.t === year ? 'is-current' : undefined}>
                    <th scope="row">{fmtYear(row.t)}</th>
                    <td>{fmtNumber(row.call)}</td>
                    <td>{fmtNumber(row.fee)}</td>
                    <td>{fmtNumber(row.lpDist)}</td>
                    <td>{fmtNumber(row.netNav)}</td>
                    <td>{fmtNumber(row.cumNet)}</td>
                    <td>{fmtMultiple(row.dpi)}</td>
                    <td>{fmtMultiple(row.tvpi)}</td>
                    <td>{row.irr === null ? t('zr.na') : fmtPct(row.irr, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
      <p class="zr-note">{t('zr.example')}</p>
    </section>
  );
}
