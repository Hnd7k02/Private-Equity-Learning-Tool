/**
 * Fund-Zeitraffer (docs/MASTER_PROMPT.md §8.1, design docs/design/A-Start.dc.html): the light hero
 * card on the home page and in module 03, section 1. Twelve years of the example fund from
 * `exampleFund()`: calls down (orange), distributions up (blue), net NAV as a light area, the
 * J-curve as a black line that grows while the scrubber moves; the future is dimmed and dashed.
 *
 * Interaction: phase pills, a year slider (arrow keys), a tap on a year column, dragging the year
 * pill (or anywhere on the chart), and Play (12 years in 10 seconds, pause and resume). A tooltip
 * shows every value of the hovered year (mouse) or of the slider year (keyboard focus).
 *
 * Phase D: with `intro` the chart draws itself the first time it comes into view (J0 → J7 in
 * about 2 s, bars grow from the zero line, the trough pops with its leader line), then the pill
 * nudges once with the hint «ziehen». KPI digits roll like an odometer on discrete changes and
 * follow the slider and the drag at once. Reduced motion: no intro, no nudge, no rolling, Play
 * jumps straight to the last year.
 */
import type { JSX, TargetedPointerEvent } from 'preact';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import { Odometer } from '@/components/ui/Odometer';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { ZR_SEEK_EVENT, setZeitrafferActive, takeZeitrafferRequest } from '@/components/home/hooks';
import { frameDelta } from '@/lib/anim';
import { areaPath, clamp, linePath, scaleLinear, type Point } from '@/lib/chart';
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
  plotArea,
  tailLine,
  valueAxis,
  yAt,
  yearAtX,
  yearScale,
  yearTicks,
  zeroCrossing,
} from '@/lib/labs/fundchart';
import {
  ZR_PLAY_MS,
  ZR_START_YEAR,
  activeYear,
  advance,
  barShown,
  introDuration,
  introPos,
  leaderLabel,
  nextPlayState,
  phaseOf,
  playStart,
  tooltipLeft,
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
import '@/styles/zr-plus.css';

const t = translator(dict, 'de');

export interface FundZeitrafferProps {
  /** Compact variant inside module text: a bit smaller, no hero shadow. */
  compact?: boolean;
  /** Draw the fund from year 0 the first time the card comes into view (home page). */
  intro?: boolean;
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

type IntroState = 'off' | 'pending' | 'armed' | 'running' | 'done';

/** Two-line trough label and one-line break-even label: pill sizes in px (mono 11 px). */
const LINE = 13;
const PAD_X = 8;
const PAD_Y = 4;
const pill = (lines: string[]) => ({
  w: Math.max(...lines.map((l) => monoWidth(l, 11))) + 2 * PAD_X,
  h: lines.length * LINE + 2 * PAD_Y,
});

export default function FundZeitraffer({
  compact = false,
  intro = false,
}: FundZeitrafferProps): JSX.Element {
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
  const clipId = `zr-clip-${uid}`;
  const rm = usePrefersReducedMotion();
  const [pos, setPos] = useState<number>(ZR_START_YEAR);
  const [play, setPlay] = useState<PlayState>('idle');
  const [hover, setHover] = useState<number | null>(null);
  const [kbdTip, setKbdTip] = useState(false);
  // slider and drag set the values at once; steps, phases, taps and playback roll the digits
  const [instantVals, setInstantVals] = useState(false);
  const [introState, setIntroState] = useState<IntroState>(intro ? 'pending' : 'off');
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [inView, setInView] = useState(false);

  const posRef = useRef(pos);
  posRef.current = pos;
  const introRef = useRef(introState);
  introRef.current = introState;
  const introTarget = useRef(ZR_START_YEAR);
  const introRaf = useRef(0);
  const snapRaf = useRef(0);
  const hintDone = useRef(false);
  const hintTimer = useRef(0);
  const rootRef = useRef<HTMLElement>(null);

  const introOn = introState === 'armed' || introState === 'running';
  // the scrubber glides on a phase or column jump; slider, drag, playback and intro follow at once
  const shown = useTween(pos, 700, rm || play === 'playing' || introOn || dragging);

  const year = activeYear(pos, life);
  const shownYear = activeYear(shown, life);
  const k = zrKpis(r.rows, year);
  const phase = phaseOf(year, phases);
  const text = phaseTexts(phase, r);

  const hideHint = () => {
    hintDone.current = true;
    window.clearTimeout(hintTimer.current);
    setHint(false);
    setNudge(false);
  };
  const showHint = (reduce: boolean) => {
    if (hintDone.current) return;
    hintDone.current = true;
    setHint(true);
    if (reduce) return;
    setNudge(true);
    hintTimer.current = window.setTimeout(() => setHint(false), 4000);
  };

  const finishIntro = () => {
    if (introRef.current !== 'armed' && introRef.current !== 'running') return;
    cancelAnimationFrame(introRaf.current);
    introRef.current = 'done';
    setIntroState('done');
  };

  const runIntro = () => {
    const target = introTarget.current;
    const dur = introDuration(target);
    const t0 = performance.now();
    introRef.current = 'running';
    setIntroState('running');
    setInstantVals(false);
    const stepFn = (now: number) => {
      const p = introPos(now - t0, target, dur);
      setPos(p);
      if (now - t0 >= dur) {
        setPos(target);
        introRef.current = 'done';
        setIntroState('done');
        showHint(false);
        return;
      }
      introRaf.current = requestAnimationFrame(stepFn);
    };
    introRaf.current = requestAnimationFrame(stepFn);
  };

  // a discrete or continuous change of the year from any control
  const seek = (y: number, continuous = false) => {
    finishIntro();
    cancelAnimationFrame(snapRaf.current);
    setPlay((s) => nextPlayState(s, 'seek'));
    setInstantVals(continuous);
    setPos(y);
    hideHint();
  };

  // hydration: arm the intro (home) or take a year the hero monitor asked for
  useEffect(() => {
    const req = takeZeitrafferRequest();
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!intro || reduce) {
      introRef.current = 'off';
      setIntroState('off');
      if (req !== null) seek(clamp(req, 1, life));
    } else {
      introTarget.current = clamp(req ?? ZR_START_YEAR, 1, life);
      introRef.current = 'armed';
      setIntroState('armed');
      setPos(0);
    }
    const el = rootRef.current;
    let io: IntersectionObserver | null = null;
    let seen = false;
    const first = () => {
      seen = true;
      if (introRef.current === 'armed') runIntro();
      else showHint(reduce);
    };
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (es) => {
          const vis = es.some((e) => e.isIntersecting && e.intersectionRatio >= 0.349);
          setInView(vis);
          if (vis && !seen) first();
        },
        { threshold: [0, 0.35] },
      );
      io.observe(el);
    } else first();
    // later requests from the hero monitor
    const onSeek = (e: Event) => {
      const y = (e as CustomEvent<{ year: number }>).detail?.year;
      takeZeitrafferRequest();
      if (typeof y !== 'number') return;
      if (introRef.current === 'armed') introTarget.current = clamp(y, 1, life);
      else seek(clamp(y, 1, life));
    };
    window.addEventListener(ZR_SEEK_EVENT, onSeek);
    return () => {
      io?.disconnect();
      window.removeEventListener(ZR_SEEK_EVENT, onSeek);
      cancelAnimationFrame(introRaf.current);
      cancelAnimationFrame(snapRaf.current);
      window.clearTimeout(hintTimer.current);
      setZeitrafferActive(false);
    };
  }, []);

  // one moving figure at a time: the hero monitor holds while this card is in view or moving
  useEffect(() => {
    setZeitrafferActive(inView || introState === 'running' || play === 'playing');
  }, [inView, introState, play]);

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

  const onPlay = () => {
    finishIntro();
    hideHint();
    setInstantVals(false);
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
  const s = r.summary;
  const trYear = fmtYear(s.trough.year, true);
  const trLines = [t('zr.troughShort', { year: trYear }), fmtSignedMoney(s.trough.value)];
  const dyLead = narrow ? 16 : 22;
  const dxLead = narrow ? 28 : 40;
  // the domain leaves room below the trough for the label
  const lo = padBelow(
    axis.lo,
    axis.hi,
    s.trough.value,
    dyLead + pill(trLines).h / 2 + 8,
    area.y1 - area.y0,
  );
  const sy = scaleLinear([lo, axis.hi], [area.y1, area.y0]);
  const px = (pts: Point[]): Point[] => pts.map(([x, y]) => [sx(x), sy(y)]);

  const xNow = sx(shown);
  const curvePx = px(cumPts);
  const pastD = linePath(px(partialLine(cumPts, shown)));
  const futureD = linePath(px(tailLine(cumPts, shown)));
  const navD = areaPath(px(navPts), px(navPts.map(([x]) => [x, 0])));
  const dotY = sy(yAt(cumPts, shown));

  // scrubber pill with chevrons (a drag handle)
  const pillText = fmtYear(shownYear, true);
  const pillW = monoWidth(pillText, 12) + 38;
  const pillX = Math.min(Math.max(0, xNow - pillW / 2), width - pillW);
  const hintRight = pillX + pillW + 64 < width;

  // markers: trough on the curve, break-even where the curve crosses zero
  const trX = sx(s.trough.year);
  const trY = sy(s.trough.value);
  const beData = zeroCrossing(cumPts);
  const beX = beData === null ? null : sx(beData);
  const labelArea = { x0: 2, x1: width - 2, y0: area.y0, y1: area.y1 + 2 };
  const trLabel = leaderLabel({
    ax: trX,
    ay: trY,
    r: 4.5,
    sizes: [pill(trLines), pill(trLines.slice(0, 1))],
    area: { ...labelArea, x0: area.x0 + 2 },
    dir: 'below',
    vertical: ['below'],
    sides: ['right', 'left', 'center'],
    dx: dxLead,
    dy: dyLead,
    avoidLine: curvePx,
    avoidX: [xNow],
  });
  const trShown = trLines.slice(0, trLabel.size === 0 ? 2 : 1);
  const beText = t('zr.breakEven', { year: fmtYear(s.breakEvenYear ?? life, true) });
  const beLabel =
    beX === null
      ? null
      : leaderLabel({
          ax: beX,
          ay: sy(0),
          r: 4.5,
          sizes: [pill([beText])],
          area: labelArea,
          dir: 'above',
          vertical: ['above', 'below'],
          sides: ['left', 'right'],
          dx: dxLead,
          dy: narrow ? 18 : 26,
          avoid: [trLabel.box],
          avoidLine: curvePx,
          avoidX: [xNow],
        });
  const trFuture = s.trough.year > shown + 1e-6;
  const beFuture = beData !== null && beData > shown + 1e-6;
  const trPending = introOn && pos < s.trough.year;
  const bePending = introOn && (beData === null || pos < beData);

  // pointer: tap a column = jump to that year; drag = scrub continuously, snap on release
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const toSvgX = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    return rect && rect.width > 0 ? ((clientX - rect.left) / rect.width) * width : 0;
  };
  const snapTo = (target: number) => {
    const from = posRef.current;
    if (rm || Math.abs(target - from) < 1e-3) {
      setPos(target);
      return;
    }
    const t0 = performance.now();
    const stepFn = (now: number) => {
      const kk = Math.min(1, (now - t0) / 180);
      const e = 1 - Math.pow(1 - kk, 3);
      setPos(from + (target - from) * e);
      if (kk < 1) snapRaf.current = requestAnimationFrame(stepFn);
    };
    snapRaf.current = requestAnimationFrame(stepFn);
  };
  const onPointerDown = (e: TargetedPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    finishIntro();
    drag.current = { x: e.clientX, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: TargetedPointerEvent<SVGSVGElement>) => {
    const x = toSvgX(e.clientX);
    const d = drag.current;
    if (e.pointerType === 'mouse') {
      const onHandle = Math.abs(x - xNow) <= 14;
      setHover(
        d?.moved || onHandle ? year : x >= area.x0 && x <= area.x1 ? yearAtX(x, sx, life) : null,
      );
    }
    if (!d) return;
    if (!d.moved && Math.abs(e.clientX - d.x) < 4) return;
    if (!d.moved) setDragging(true);
    d.moved = true;
    seek(clamp(sx.invert(x), 1, life), true);
  };
  const onPointerUp = (e: TargetedPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) {
      setDragging(false);
      snapTo(clamp(Math.round(posRef.current), 1, life));
      return;
    }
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

  // year tooltip: mouse hover over a column, or the slider while it has keyboard focus
  const tipYear = hover ?? (kbdTip ? year : null);
  const lastTip = useRef(ZR_START_YEAR);
  if (tipYear !== null) lastTip.current = tipYear;
  const tipRow = r.rows[lastTip.current - 1]!;
  const tipX = hover !== null ? sx(hover) : xNow;
  const tipW = Math.min(272, width - 8);
  const tipPhase = phaseOf(lastTip.current, phases);
  const valuesInstant = rm || instantVals;

  return (
    <section
      ref={rootRef}
      class={`zr ${compact ? 'card is-compact' : 'card-hero'}`}
      aria-label={t('zr.title')}
      data-play={play}
      data-intro={introState}
      data-dragging={dragging ? 'true' : undefined}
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
              <span class="zr-phase-label">{t(PHASE_LABEL[p.id])}</span>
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
            <Odometer
              text={t('zr.yearOf', { year: pad2(year), life: pad2(life) })}
              instant={valuesInstant}
            />
          </dd>
        </div>
        <div class="zr-kpi" data-kpi="dpi">
          <dt>{t('zr.kpi.dpi')}</dt>
          <dd>
            <Odometer text={fmtMultiple(k.dpi)} instant={valuesInstant} />
          </dd>
        </div>
        <div class="zr-kpi" data-kpi="tvpi">
          <dt>{t('zr.kpi.tvpi')}</dt>
          <dd>
            <Odometer text={fmtMultiple(k.tvpi)} instant={valuesInstant} />
          </dd>
        </div>
        <div class="zr-kpi" data-kpi="irr">
          <dt>{t('zr.kpi.irr')}</dt>
          <dd>
            <Odometer text={fmtIrr(k.irr)} instant={valuesInstant} />
          </dd>
        </div>
        <div class={`zr-kpi ${k.cumNet < 0 ? 'is-neg' : 'is-pos'}`} data-kpi="cum">
          <dt>
            <span class="zr-kpi-long">{t('zr.kpi.cum')}</span>
            <span class="zr-kpi-short" aria-hidden="true">
              {t('zr.kpi.cumShort')}
            </span>
          </dt>
          <dd>
            <Odometer text={fmtSignedMoney(k.cumNet, true)} instant={valuesInstant} />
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
        <li class="zr-legend-future">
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
              setDragging(false);
            }}
            onPointerLeave={() => setHover(null)}
          >
            <defs>
              <clipPath id={clipId}>
                <rect
                  x={0}
                  y={0}
                  width={introOn ? Math.max(0, xNow) : width}
                  height={height + 20}
                />
              </clipPath>
            </defs>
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
              {narrow ? (
                <text class="zr-unit is-axis" x={0} y={area.y0 - 14}>
                  {t('zr.unit')}
                </text>
              ) : (
                <text class="zr-unit" x={area.x0 + 6} y={area.y0 + 13}>
                  {t('zr.unit')}
                </text>
              )}
            </g>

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

            <g class="zr-plot">
              {/* net NAV, calls and distributions */}
              <path class="zr-nav" d={navD} clip-path={`url(#${clipId})`} />
              <g class="zr-bars-call">
                {series.calls.map((c, i) => {
                  const b = columnBar(i + 1, -c, sx, sy, 0.5, 34);
                  const pending = introOn && !barShown(i + 1, pos);
                  return (
                    <rect
                      key={i}
                      class={pending ? 'is-pending' : undefined}
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={2}
                    />
                  );
                })}
              </g>
              <g class="zr-bars-dist">
                {series.dists.map((d, i) => {
                  const b = columnBar(i + 1, d, sx, sy, 0.5, 34);
                  const pending = introOn && !barShown(i + 1, pos);
                  return (
                    <rect
                      key={i}
                      class={pending ? 'is-pending' : undefined}
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={2}
                    />
                  );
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
              {/* the hovered year stays readable in the dimmed future */}
              {hover !== null && hover > shown && (
                <g class="zr-hl" aria-hidden="true">
                  {(() => {
                    const c = columnBar(hover, -series.calls[hover - 1]!, sx, sy, 0.5, 34);
                    const d = columnBar(hover, series.dists[hover - 1]!, sx, sy, 0.5, 34);
                    return (
                      <>
                        <rect class="zr-hl-call" x={c.x} y={c.y} width={c.w} height={c.h} rx={2} />
                        <rect class="zr-hl-dist" x={d.x} y={d.y} width={d.w} height={d.h} rx={2} />
                      </>
                    );
                  })()}
                </g>
              )}
              <path class={`zr-curve-future ${introOn ? 'is-hidden' : ''}`} d={futureD} />
              <path class="zr-curve" d={pastD} />

              {hover !== null && (
                <g class="zr-guide" aria-hidden="true">
                  <line x1={sx(hover)} x2={sx(hover)} y1={area.y0} y2={area.y1} />
                  <circle cx={sx(hover)} cy={sy(series.cum[hover]!)} r={4} />
                </g>
              )}

              <line class="zr-scrub-line" x1={xNow} x2={xNow} y1={26} y2={area.y1} />

              {/* trough and break-even with leader lines */}
              <g
                class={`zr-mark zr-tr ${trFuture ? 'is-future' : ''} ${trPending ? 'is-pending' : ''}`}
              >
                <path
                  class="zr-leader"
                  d={trLabel.path}
                  style={{ '--len': `${trLabel.len.toFixed(1)}px` }}
                />
                <circle class="zr-mark-dot" cx={trX} cy={trY} r={4.5} />
                <g class="zr-pill-label" data-label="trough">
                  <rect
                    x={trLabel.box.x}
                    y={trLabel.box.y}
                    width={trLabel.box.w}
                    height={trLabel.box.h}
                    rx={8}
                  />
                  <text x={trLabel.box.x + PAD_X} y={trLabel.box.y + PAD_Y + 10}>
                    {trShown.map((l, i) => (
                      <tspan
                        key={i}
                        class={i === 0 ? 'zr-lbl-1' : 'zr-lbl-2'}
                        x={trLabel.box.x + PAD_X}
                        dy={i === 0 ? 0 : LINE}
                      >
                        {l}
                      </tspan>
                    ))}
                  </text>
                </g>
              </g>
              {beX !== null && beLabel && (
                <g
                  class={`zr-mark zr-be ${beFuture ? 'is-future' : ''} ${bePending ? 'is-pending' : ''}`}
                >
                  <path
                    class="zr-leader"
                    d={beLabel.path}
                    style={{ '--len': `${beLabel.len.toFixed(1)}px` }}
                  />
                  <circle class="zr-be-dot" cx={beX} cy={sy(0)} r={4.5} />
                  <g class="zr-pill-label" data-label="break-even">
                    <rect
                      x={beLabel.box.x}
                      y={beLabel.box.y}
                      width={beLabel.box.w}
                      height={beLabel.box.h}
                      rx={8}
                    />
                    <text x={beLabel.box.x + PAD_X} y={beLabel.box.y + PAD_Y + 10}>
                      {beText}
                    </text>
                  </g>
                </g>
              )}

              {/* scrubber dot and the year pill as a drag handle (on top) */}
              <g class="zr-scrub" aria-hidden="true">
                <circle cx={xNow} cy={dotY} r={7} />
                <g
                  class={`zr-handle ${nudge ? 'is-nudge' : ''}`}
                  onAnimationEnd={() => setNudge(false)}
                >
                  <rect x={pillX} y={2} width={pillW} height={24} rx={12} />
                  <path
                    class="zr-handle-chev"
                    d={`M${(pillX + 12).toFixed(1)},10.5l-3.5,3.5l3.5,3.5M${(pillX + pillW - 12).toFixed(1)},10.5l3.5,3.5l-3.5,3.5`}
                  />
                  <text x={pillX + pillW / 2} y={18.2} text-anchor="middle">
                    {pillText}
                  </text>
                </g>
                {hint && (
                  <text
                    class="zr-drag-hint"
                    x={hintRight ? pillX + pillW + 8 : pillX - 8}
                    y={18}
                    text-anchor={hintRight ? 'start' : 'end'}
                  >
                    {t('zr.hint')}
                  </text>
                )}
                <rect class="zr-handle-hit" x={xNow - 14} y={0} width={28} height={area.y1} />
              </g>
            </g>
          </svg>
          <div
            class={`zr-tip ${tipYear !== null ? 'is-on' : ''}`}
            aria-hidden="true"
            style={{
              left: `${tooltipLeft(tipX, width, tipW)}px`,
              top: `${area.y0 + 8}px`,
              width: `${tipW}px`,
            }}
          >
            <p class="zr-tip-head">
              <span class="zr-tip-year">{fmtYear(tipRow.t, true)}</span>
              <span class="zr-tip-phase">{t(PHASE_LABEL[tipPhase.id])}</span>
            </p>
            <dl class="zr-tip-rows">
              <div>
                <dt>
                  <span class="zr-sw zr-sw-call" />
                  {t('zr.tip.call')}
                </dt>
                <dd>{fmtSignedMoney(-tipRow.call, true)}</dd>
              </div>
              <div>
                <dt>
                  <span class="zr-sw zr-sw-dist" />
                  {t('zr.tip.dist')}
                </dt>
                <dd>{fmtMoney(tipRow.lpDist)}</dd>
              </div>
              <div>
                <dt>
                  <span class="zr-sw zr-sw-nav" />
                  {t('zr.tip.nav')}
                </dt>
                <dd>{fmtMoney(tipRow.netNav)}</dd>
              </div>
              <div class={tipRow.cumNet < 0 ? 'is-neg' : 'is-pos'}>
                <dt>
                  <span class="zr-sw zr-sw-line" />
                  {t('zr.tip.cum')}
                </dt>
                <dd>{fmtSignedMoney(tipRow.cumNet, true)}</dd>
              </div>
            </dl>
            <p class="zr-tip-foot">
              {t('zr.tip.foot', {
                dpi: fmtMultiple(tipRow.dpi),
                tvpi: fmtMultiple(tipRow.tvpi),
                irr: tipRow.irr === null ? t('zr.na') : fmtPct(tipRow.irr),
              })}
            </p>
          </div>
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
            onInput={(e) => seek(Number((e.currentTarget as HTMLInputElement).value), true)}
            onFocus={(e) => {
              if ((e.currentTarget as HTMLElement).matches(':focus-visible')) setKbdTip(true);
            }}
            onBlur={() => setKbdTip(false)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setKbdTip(false);
              else if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End')
                setKbdTip(true);
            }}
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
