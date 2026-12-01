/**
 * Hero «Fonds-Monitor» (Phase D, home page): the money of the example fund flowing
 * LP → Fonds → Firmen → zurück, year by year. Dots run along the flows in proportion to the
 * year's amounts (SVG animateMotion), the counters roll like an odometer, the J-curve grows
 * below. Every number from the calculation core (src/lib/home/monitor.ts).
 *
 * Autoplay steps one fund year every 1.6 s while the card is in view and pauses at the end;
 * a pause button stops it (WCAG 2.2.2). Reduced motion: no autoplay, no dots, year 12 shown,
 * years still steppable with the buttons.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { home } from '@/i18n/dict/home';
import { translator } from '@/i18n/types';
import { fmtMoney, fmtYear } from '@/lib/format';
import { monitorYears, sparkPoints, sparkZero, type MonitorYear } from '@/lib/home/monitor';
import { EXAMPLE_FUND } from '@/lib/pm';
import { Odometer } from '@/components/ui/Odometer';
import { useElementWidth, useInView, usePrefersReducedMotion } from '@/components/ui/hooks';

const t = translator(home, 'de');
const STEP_MS = 1600;
const HOLD_MS = 3600;

/** Signed money with the minus before the currency («−USD 796’324»). */
const money = (v: number) => fmtMoney(v);

interface Geo {
  w: number;
  h: number;
  lp: { x: number; y: number; w: number; h: number };
  fund: { x: number; y: number; w: number; h: number };
  firms: { x: number; y: number; w: number; h: number }[];
  font: number;
}

/** Node layout for a drawing width (the SVG is drawn 1:1 at the measured width). */
function geometry(width: number): Geo {
  const w = Math.max(320, Math.min(560, Math.round(width)));
  const small = w < 440;
  const h = small ? 214 : 232;
  const cy = h / 2;
  const lpW = small ? 76 : 92;
  const lpH = small ? 54 : 60;
  const fundW = small ? 84 : 100;
  const fundH = small ? 64 : 72;
  const firmW = small ? 70 : 90;
  const firmH = small ? 36 : 40;
  const gap = small ? 16 : 22;
  const firmsTop = cy - (3 * firmH + 2 * gap) / 2;
  return {
    w,
    h,
    font: small ? 12 : 13,
    lp: { x: 1, y: cy - lpH / 2, w: lpW, h: lpH },
    fund: { x: Math.round(w * (small ? 0.41 : 0.44)), y: cy - fundH / 2, w: fundW, h: fundH },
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
  const wrap = useRef<HTMLDivElement>(null);
  const width = useElementWidth(wrap, 520);
  const inView = useInView(wrap, '0px');
  const [year, setYear] = useState(4);
  const [paused, setPaused] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const last = years.length;

  useEffect(() => setHydrated(true), []);
  // reduced motion: show the end state, no autoplay
  useEffect(() => {
    if (rm) setYear(last);
  }, [rm, last]);

  const playing = hydrated && !rm && !paused && inView;
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(
      () => setYear((y) => (y >= last ? 1 : y + 1)),
      year >= last ? HOLD_MS : STEP_MS,
    );
    return () => window.clearTimeout(id);
  }, [playing, year, last]);

  const g = geometry(width);
  const y: MonitorYear = years[year - 1]!;
  const lpR = g.lp.x + g.lp.w;
  const fundL = g.fund.x;
  const fundR = g.fund.x + g.fund.w;
  const cy = g.h / 2;
  const callPath = arc(lpR, cy - 12, fundL, cy - 12, -56);
  const distPath = arc(fundL, cy + 12, lpR, cy + 12, 56);
  const investPaths = g.firms.map((f) => arc(fundR, cy - 10, f.x, f.y + f.h / 2 - 7, -16));
  const exitPaths = g.firms.map((f) => arc(f.x, f.y + f.h / 2 + 7, fundR, cy + 10, 16));
  const showDots = hydrated && !rm && !paused;
  const sw = (s: number) => (1.2 + s * 3.4).toFixed(2);
  const net = y.cumNet;
  const sparkW = 240;
  const sparkH = 40;
  const zeroY = sparkZero(years, sparkH);
  const dotY = (() => {
    const pts = sparkPoints(years, year, sparkW, sparkH).split(' ');
    return Number(pts[pts.length - 1]!.split(',')[1]);
  })();

  const label = t('mon.aria', {
    t: year,
    called: money(y.cumCall),
    back: money(y.cumDist),
    net: money(net),
  });

  return (
    <div class="hm" data-hero-monitor>
      <div class="hm-head">
        <div class="hm-title">
          <span class="hm-live" aria-hidden="true" data-on={playing ? 'true' : 'false'} />
          <span class="hm-eyebrow">{t('mon.title')}</span>
          <span class="hm-sub">
            {t('mon.eyebrow', { commit: fmtMoney(EXAMPLE_FUND.commitment) })}
          </span>
        </div>
        <div class="hm-controls">
          <button
            type="button"
            class="hm-btn"
            aria-label={t('mon.prev')}
            onClick={() => {
              setPaused(true);
              setYear((v) => Math.max(1, v - 1));
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M9 3L5 7L9 11" />
            </svg>
          </button>
          <span class="hm-year mono" data-phase={y.phase}>
            <span>{fmtYear(year, true)}</span>
            <span class="hm-phase">{t(`mon.phase.${y.phase}`)}</span>
          </span>
          <button
            type="button"
            class="hm-btn"
            aria-label={t('mon.next')}
            onClick={() => {
              setPaused(true);
              setYear((v) => Math.min(last, v + 1));
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M5 3L9 7L5 11" />
            </svg>
          </button>
          {!rm && (
            <button
              type="button"
              class="hm-btn"
              aria-pressed={!paused}
              aria-label={paused ? t('mon.play') : t('mon.pause')}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? (
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M4.5 3L10.5 7L4.5 11Z" class="fill" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M5 3.5V10.5M9 3.5V10.5" />
                </svg>
              )}
            </button>
          )}
        </div>
      </div>

      <div class="hm-stage" ref={wrap}>
        <svg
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
          <text
            x={(lpR + fundL) / 2}
            y={cy - 66}
            class="hm-flow-label is-call"
            text-anchor="middle"
          >
            {t('mon.flow.call')}
          </text>
          <text x={(lpR + fundL) / 2} y={cy - 51} class="hm-flow-amount" text-anchor="middle">
            {money(y.call)}
          </text>
          <text
            x={(lpR + fundL) / 2}
            y={cy + 62}
            class="hm-flow-label is-dist"
            text-anchor="middle"
          >
            {t('mon.flow.dist')}
          </text>
          <text x={(lpR + fundL) / 2} y={cy + 77} class="hm-flow-amount" text-anchor="middle">
            {money(y.dist)}
          </text>
          {/* moving money */}
          {showDots && (
            <>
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
            </>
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
        </div>
        <div class="hm-kpi is-dist">
          <dt>{t('mon.kpi.back')}</dt>
          <dd class="mono">
            <Odometer text={money(y.cumDist)} instant={rm} />
          </dd>
        </div>
        <div class={`hm-kpi is-net ${net < 0 ? 'is-neg' : 'is-pos'}`}>
          <dt>{t('mon.kpi.net')}</dt>
          <dd class="mono">
            <Odometer text={money(net)} instant={rm} />
          </dd>
        </div>
      </dl>
      <div class="hm-jstrip">
        <span class="hm-jstrip-label">{t('mon.spark', { t: year })}</span>
        <div class="hm-jstrip-plot">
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
            class="hm-jstrip-dot"
            aria-hidden="true"
            style={{ left: `${(year / last) * 100}%`, top: `${(dotY / sparkH) * 100}%` }}
          />
        </div>
      </div>
      <p class="hm-note">{t('mon.note')}</p>
    </div>
  );
}
