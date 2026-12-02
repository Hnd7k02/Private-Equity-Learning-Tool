/**
 * Hero «Fonds-Monitor» (Phase D, home page): the money of the example fund flowing
 * LP → Fonds → Firmen → zurück, year by year. Dots run along the flows in proportion to the
 * year's amounts (SVG animateMotion), the counters roll like an odometer, the J-curve grows in
 * the net tile. Every number from the calculation core (src/lib/home/monitor.ts).
 *
 * Autoplay: one fund year every 2.4 s from year 1, a hold on year 12, then again. It runs only
 * while at least half of the card is visible, the tab is visible and the Fund-Zeitraffer below
 * is neither in view nor moving (one moving figure at a time), and it pauses while the
 * pointer or the focus is in the card; the pause button stops it for good (WCAG 2.2.2).
 * Reduced motion: no autoplay, no dots, no transitions; year 12 shown, years still steppable.
 * «Im Zeitraffer ansehen» hands the year to the Fund-Zeitraffer below.
 *
 * Layout shift: the SVG height is fixed in CSS by a container query on the stage (232 px, or
 * 200 px below 440 px stage width, the same breakpoint as `geometry`), so hydration never moves
 * anything.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { home } from '@/i18n/dict/home';
import { translator } from '@/i18n/types';
import { fmtMoney, fmtYear } from '@/lib/format';
import { monitorYears, sparkPoints, sparkZero, type MonitorYear } from '@/lib/home/monitor';
import { EXAMPLE_FUND } from '@/lib/pm';
import { Odometer } from '@/components/ui/Odometer';
import { useElementWidth, usePrefersReducedMotion } from '@/components/ui/hooks';
import {
  requestZeitrafferYear,
  usePageVisible,
  useVisibleRatio,
  useZeitrafferActive,
} from '@/components/home/hooks';
import { HomeIcon } from '@/components/home/icons';

const t = translator(home, 'de');
const STEP_MS = 2400;
const HOLD_MS = 3600;
/** Width the SVG is drawn at before hydration (the CSS height stays the same). */
const SSR_WIDTH = 520;

/** Signed money with the minus before the currency («−USD 796’324»). */
const money = (v: number) => fmtMoney(v);

interface Geo {
  w: number;
  h: number;
  lp: { x: number; y: number; w: number; h: number };
  fund: { x: number; y: number; w: number; h: number };
  firms: { x: number; y: number; w: number; h: number }[];
  font: number;
  small: boolean;
}

/** Node layout for a drawing width (the SVG is drawn 1:1 at the measured width). */
export function geometry(width: number): Geo {
  const w = Math.max(300, Math.min(560, Math.round(width)));
  const small = width < 440;
  const h = small ? 200 : 232;
  const cy = h / 2;
  const lpW = small ? 74 : 92;
  const lpH = small ? 52 : 60;
  const fundW = small ? 80 : 100;
  const fundH = small ? 60 : 72;
  const firmW = small ? 66 : 90;
  const firmH = small ? 34 : 40;
  const gap = small ? 14 : 22;
  const firmsTop = cy - (3 * firmH + 2 * gap) / 2;
  return {
    w,
    h,
    small,
    font: small ? 12 : 13,
    lp: { x: 1, y: cy - lpH / 2, w: lpW, h: lpH },
    fund: { x: Math.round(w * (small ? 0.42 : 0.44)), y: cy - fundH / 2, w: fundW, h: fundH },
    firms: [0, 1, 2].map((i) => ({
      x: w - firmW - 1,
      y: firmsTop + i * (firmH + gap),
      w: firmW,
      h: firmH,
    })),
  };
}

/** Curved path between two points, bulging up (sign −1) or down (+1). */
function arc(x1: number, y1: number, x2: number, y2: number, bulge: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + bulge;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

function Dots({ path, n, cls, dur }: { path: string; n: number; cls: string; dur: number }) {
  if (n <= 0) return null;
  return (
    <g class={cls}>
      {Array.from({ length: n }, (_, i) => (
        <circle key={`${path}-${n}-${i}`} r="3.6">
          <animateMotion
            {...({
              dur: `${dur}s`,
              repeatCount: 'indefinite',
              begin: `${(-(i * dur) / n).toFixed(2)}s`,
              path,
              calcMode: 'linear',
            } as Record<string, string>)}
          />
        </circle>
      ))}
    </g>
  );
}

const dotsFor = (strength: number) =>
  strength <= 0.02 ? 0 : Math.max(1, Math.round(strength * 4));

export default function HeroMonitor(): JSX.Element {
  const years = useMemo(() => monitorYears(), []);
  const rm = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const width = useElementWidth(stage, SSR_WIDTH);
  const inView = useVisibleRatio(root, 0.5);
  const pageVisible = usePageVisible();
  // only one moving figure at a time: hold while the Fund-Zeitraffer is in view or moving
  const zrActive = useZeitrafferActive();
  const [year, setYear] = useState(1);
  // paused by the user (button or year step) vs. held while pointer or focus is in the card
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [announce, setAnnounce] = useState('');
  const last = years.length;

  useEffect(() => setHydrated(true), []);
  // reduced motion: show the end state, no autoplay
  useEffect(() => {
    if (rm) setYear(last);
  }, [rm, last]);

  // hover and focus hold the autoplay (and release it unless the user paused)
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = () => setHeld(true);
    const off = (e: Event) => {
      if (e.type === 'focusout') {
        const next = (e as FocusEvent).relatedTarget as Node | null;
        if (next && el.contains(next)) return;
        if (el.matches(':hover')) return;
      }
      if (e.type === 'pointerleave' && el.contains(document.activeElement)) return;
      setHeld(false);
    };
    el.addEventListener('pointerenter', on);
    el.addEventListener('focusin', on);
    el.addEventListener('pointerleave', off);
    el.addEventListener('focusout', off);
    return () => {
      el.removeEventListener('pointerenter', on);
      el.removeEventListener('focusin', on);
      el.removeEventListener('pointerleave', off);
      el.removeEventListener('focusout', off);
    };
  }, []);

  const playing = hydrated && !rm && !paused && !held && !zrActive && inView && pageVisible;
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(
      () => setYear((y) => (y >= last ? 1 : y + 1)),
      year >= last ? HOLD_MS : STEP_MS,
    );
    return () => window.clearTimeout(id);
  }, [playing, year, last]);

  // dots while autoplay is on and the card is in view; hover, focus or a hidden tab freeze them
  const showDots = hydrated && !rm && !paused && inView;
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof svg.pauseAnimations !== 'function') return;
    if (held || zrActive || !pageVisible) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [held, zrActive, pageVisible, showDots]);

  const g = geometry(width);
  const y: MonitorYear = years[year - 1]!;
  const lpR = g.lp.x + g.lp.w;
  const fundL = g.fund.x;
  const fundR = g.fund.x + g.fund.w;
  const cy = g.h / 2;
  const bulge = g.small ? 50 : 56;
  const callPath = arc(lpR, cy - 12, fundL, cy - 12, -bulge);
  const distPath = arc(fundL, cy + 12, lpR, cy + 12, bulge);
  const investPaths = g.firms.map((f) => arc(fundR, cy - 10, f.x, f.y + f.h / 2 - 7, -16));
  const exitPaths = g.firms.map((f) => arc(f.x, f.y + f.h / 2 + 7, fundR, cy + 10, 16));
  const sw = (s: number) => (1.2 + s * 3.4).toFixed(2);
  const net = y.cumNet;
  // both bars on one scale: when «zurück» overtakes «abgerufen», the J-curve is above zero
  const scaleMax = Math.max(...years.map((x) => Math.max(x.cumCall, x.cumDist)));
  const sparkW = 240;
  const sparkH = 26;
  const zeroY = sparkZero(years, sparkH);
  const dotY = (() => {
    const pts = sparkPoints(years, year, sparkW, sparkH).split(' ');
    return Number(pts[pts.length - 1]!.split(',')[1]);
  })();
  const labelX = (lpR + fundL) / 2;
  const callTop = g.small ? cy - 60 : cy - 66;
  const distTop = g.small ? cy + 56 : cy + 62;

  const step = (d: number) => {
    setPaused(true);
    const next = Math.min(last, Math.max(1, year + d));
    setYear(next);
    const n = years[next - 1]!;
    setAnnounce(
      t('mon.live', {
        t: next,
        phase: t(`mon.phase.${n.phase}`),
        called: money(n.cumCall),
        back: money(n.cumDist),
        net: money(n.cumNet),
      }),
    );
  };

  const label = t('mon.aria', {
    t: year,
    called: money(y.cumCall),
    back: money(y.cumDist),
    net: money(net),
  });

  return (
    <div
      class="hm"
      ref={root}
      data-hero-monitor
      data-playing={playing ? 'true' : 'false'}
      data-year={year}
      aria-label={t('mon.title')}
      role="group"
    >
      <div class="hm-head">
        <div class="hm-title">
          <span class="hm-live" aria-hidden="true" data-on={playing ? 'true' : 'false'} />
          <span class="hm-eyebrow">{t('mon.title')}</span>
        </div>
        <div class="hm-controls">
          <button
            type="button"
            class="hm-btn"
            aria-label={t('mon.prev')}
            disabled={year <= 1}
            onClick={() => step(-1)}
          >
            <HomeIcon name="chevron-left" size={18} />
          </button>
          <span class="hm-year" data-phase={y.phase}>
            <span class="hm-year-n mono">{fmtYear(year, true)}</span>
            <span class="hm-phase">{t(`mon.phase.${y.phase}`)}</span>
          </span>
          <button
            type="button"
            class="hm-btn"
            aria-label={t('mon.next')}
            disabled={year >= last}
            onClick={() => step(1)}
          >
            <HomeIcon name="chevron-right" size={18} />
          </button>
          {!rm && (
            <button
              type="button"
              class="hm-btn hm-pause"
              aria-pressed={paused}
              aria-label={t('mon.pause')}
              onClick={() => setPaused((p) => !p)}
            >
              <HomeIcon name={paused ? 'play' : 'pause'} size={16} />
            </button>
          )}
        </div>
        <span class="hm-sub">
          {t('mon.eyebrow', { commit: fmtMoney(EXAMPLE_FUND.commitment) })}
        </span>
      </div>

      <div class="hm-stage" ref={stage}>
        <svg
          ref={svgRef}
          class="hm-svg"
          viewBox={`0 0 ${g.w} ${g.h}`}
          width={g.w}
          height={g.h}
          role="img"
          aria-label={label}
          style={{ fontSize: `${g.font}px` }}
        >
          <defs>
            <marker
              id="hm-arrow-o"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" class="hm-ar-o" />
            </marker>
            <marker
              id="hm-arrow-b"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" class="hm-ar-b" />
            </marker>
          </defs>
          {/* flows */}
          <path
            d={callPath}
            class="hm-flow is-call"
            style={{ strokeWidth: sw(y.flow.call) }}
            marker-end="url(#hm-arrow-o)"
          />
          <path
            d={distPath}
            class="hm-flow is-dist"
            style={{ strokeWidth: sw(y.flow.dist) }}
            marker-end="url(#hm-arrow-b)"
          />
          {investPaths.map((p, i) => (
            <path
              key={`i${i}`}
              d={p}
              class="hm-flow is-call is-thin"
              style={{ strokeWidth: sw(y.flow.invest * 0.7) }}
            />
          ))}
          {exitPaths.map((p, i) => (
            <path
              key={`e${i}`}
              d={p}
              class="hm-flow is-dist is-thin"
              style={{ strokeWidth: sw(y.flow.exit * 0.7) }}
            />
          ))}
          {/* flow labels with the amounts of the year */}
          <text x={labelX} y={callTop} class="hm-flow-label is-call" text-anchor="middle">
            {t('mon.flow.call')}
          </text>
          <text x={labelX} y={callTop + 15} class="hm-flow-amount" text-anchor="middle">
            {money(y.call)}
          </text>
          <text x={labelX} y={distTop} class="hm-flow-label is-dist" text-anchor="middle">
            {t('mon.flow.dist')}
          </text>
          <text x={labelX} y={distTop + 15} class="hm-flow-amount" text-anchor="middle">
            {money(y.dist)}
          </text>
          {/* moving money */}
          {showDots && (
            <g class="hm-moving">
              <Dots path={callPath} n={dotsFor(y.flow.call)} cls="hm-dots is-call" dur={2.2} />
              <Dots path={distPath} n={dotsFor(y.flow.dist)} cls="hm-dots is-dist" dur={2.2} />
              {investPaths.map((p, i) => (
                <Dots
                  key={`di${i}`}
                  path={p}
                  n={Math.min(2, dotsFor(y.flow.invest) - 1)}
                  cls="hm-dots is-call"
                  dur={1.6}
                />
              ))}
              {exitPaths.map((p, i) => (
                <Dots
                  key={`de${i}`}
                  path={p}
                  n={Math.min(2, dotsFor(y.flow.exit) - 1)}
                  cls="hm-dots is-dist"
                  dur={1.6}
                />
              ))}
            </g>
          )}
          {/* nodes */}
          <g class="hm-node">
            <rect x={g.lp.x} y={g.lp.y} width={g.lp.w} height={g.lp.h} rx="14" />
            <text
              x={g.lp.x + g.lp.w / 2}
              y={g.lp.y + g.lp.h / 2 - 2}
              text-anchor="middle"
              class="hm-node-title"
            >
              {t('mon.lp')}
            </text>
            <text
              x={g.lp.x + g.lp.w / 2}
              y={g.lp.y + g.lp.h / 2 + 15}
              text-anchor="middle"
              class="hm-node-sub"
            >
              {t('mon.lpSub')}
            </text>
          </g>
          <g class="hm-node is-fund">
            <rect x={g.fund.x} y={g.fund.y} width={g.fund.w} height={g.fund.h} rx="16" />
            <text
              x={g.fund.x + g.fund.w / 2}
              y={g.fund.y + g.fund.h / 2 - 2}
              text-anchor="middle"
              class="hm-node-title"
            >
              {t('mon.fund')}
            </text>
            <text
              x={g.fund.x + g.fund.w / 2}
              y={g.fund.y + g.fund.h / 2 + 15}
              text-anchor="middle"
              class="hm-node-sub"
            >
              {t('mon.fundSub')}
            </text>
          </g>
          {g.firms.map((f, i) => (
            <g class="hm-node is-firm" key={`f${i}`}>
              <rect x={f.x} y={f.y} width={f.w} height={f.h} rx="12" />
              <text
                x={f.x + f.w / 2}
                y={f.y + f.h / 2 + 4}
                text-anchor="middle"
                class="hm-node-sub"
              >
                {t('mon.firm', { x: ['A', 'B', 'C'][i]! })}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <dl class="hm-kpis">
        <div class="hm-kpi is-call">
          <dt>{t('mon.kpi.called')}</dt>
          <dd class="mono">
            <Odometer text={money(y.cumCall)} instant={rm} />
          </dd>
          <dd class="hm-bar" aria-hidden="true">
            <span style={{ width: `${(y.cumCall / scaleMax) * 100}%` }} />
          </dd>
        </div>
        <div class="hm-kpi is-dist">
          <dt>{t('mon.kpi.back')}</dt>
          <dd class="mono">
            <Odometer text={money(y.cumDist)} instant={rm} />
          </dd>
          <dd class="hm-bar" aria-hidden="true">
            <span style={{ width: `${(y.cumDist / scaleMax) * 100}%` }} />
          </dd>
        </div>
        <div class={`hm-kpi is-net ${net < 0 ? 'is-neg' : 'is-pos'}`}>
          <dt>{t('mon.kpi.net')}</dt>
          <dd class="mono">
            <Odometer text={money(net)} instant={rm} />
          </dd>
          <dd class="hm-spark">
            <svg
              viewBox={`0 0 ${sparkW} ${sparkH}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={t('mon.sparkAria', { t: year, net: money(net) })}
            >
              <line x1="0" x2={sparkW} y1={zeroY} y2={zeroY} class="hm-spark-zero" />
              <polyline
                points={sparkPoints(years, years.length, sparkW, sparkH)}
                class="hm-spark-ghost"
              />
              <polyline points={sparkPoints(years, year, sparkW, sparkH)} class="hm-spark-line" />
            </svg>
            <span
              class="hm-spark-dot"
              aria-hidden="true"
              style={{ left: `${(year / last) * 100}%`, top: `${(dotY / sparkH) * 100}%` }}
            />
          </dd>
        </div>
      </dl>
      <div class="hm-foot">
        <p class="hm-note">{t('mon.note')}</p>
        <a class="hm-link" href="#zeitraffer" onClick={() => requestZeitrafferYear(year)}>
          {t('mon.toZr')}
          <HomeIcon name="arrow-down" size={16} />
        </a>
      </div>
      <p class="sr-only" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
