/**
 * J-Kurven-Labor (docs/MASTER_PROMPT.md §8.2) on the dark stage: call pace, distribution profile,
 * growth, fund life and management fee change the J-curve of the example fund live. Scenarios
 * morph the curve, the bars and the gross-to-net bridge (useTween over one flat frame array);
 * sliders follow instantly. The base scenario stays visible as a thin grey ghost line.
 */
import type { JSX } from 'preact';
import { useId, useMemo, useRef, useState } from 'preact/hooks';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { clamp, linePath, niceTicks, scaleLinear, type Point } from '@/lib/chart';
import { TIMES, fmtMoney, fmtMultiple, fmtNumber, fmtPct, fmtYear, fmtYears } from '@/lib/format';
import { EXAMPLE_FUND } from '@/lib/pm';
import {
  axisMio,
  columnBar,
  fmtPctAuto,
  fmtSignedMoney,
  minPoint,
  monoWidth,
  monotoneSample,
  padBelow,
  partialLine,
  placeLabel,
  plotArea,
  yearTicks,
  zeroCrossing,
  type Box,
} from '@/lib/labs/fundchart';
import {
  JC_BASE,
  JC_RANGES,
  JC_SCENARIOS,
  bridgeTicks,
  curveStats,
  grossToNetBridge,
  jcFrame,
  jcParams,
  jcStory,
  jcYearTip,
  sameInputs,
  matchScenario,
  packFrame,
  secondRate,
  simulateJc,
  unpackFrame,
  viewSeries,
  type BridgeId,
  type JcInputs,
  type JcScenarioId,
  type JcView,
  type StoryLine,
} from '@/lib/labs/jcurve';
import { jcurve as dict } from '@/i18n/dict/jcurve';
import { signedDelta } from '@/components/lab/Kpi';
import { fmtPp } from '@/lib/format';
import { translator } from '@/i18n/types';
import '@/styles/labs/j-kurve.css';
import { ChartFrame, HitRect, markProps, useChartCursor } from '@/components/lab/ChartTip';

const t = translator(dict, 'de');

export interface JCurveLabProps {
  fullPage?: boolean;
  /** Initial view: "brutto" shows the gross J-curve first. */
  tab?: string;
}

const SCENARIO_LABEL = {
  base: 'jc.s.base',
  fast: 'jc.s.fast',
  late: 'jc.s.late',
  nofee: 'jc.s.nofee',
  crisis: 'jc.s.crisis',
} as const;

const BRIDGE_LABEL: Record<BridgeId, Parameters<typeof t>[0]> = {
  gross: 'jc.b.gross',
  fees: 'jc.b.fees',
  feeDrag: 'jc.b.feeDrag',
  carry: 'jc.b.carry',
  navEnd: 'jc.b.navEnd',
  rest: 'jc.b.rest',
  net: 'jc.b.net',
};

function scenarioTitle(id: JcScenarioId, i: JcInputs): string {
  switch (id) {
    case 'fast':
      return t('jc.st.fast', { first: fmtPct(i.first, 0), rest: fmtPct(i.rest, 0) });
    case 'late':
      return t('jc.st.late', { bow: fmtNumber(i.bow, 'de', { digits: 1 }) });
    case 'nofee':
      return t('jc.st.nofee', { fee: fmtPct(i.fee, 0) });
    case 'crisis':
      return t('jc.st.crisis', { growth: fmtPct(i.growth, 0) });
    default:
      return t('jc.st.base');
  }
}

const fmtIrr = (v: number) => (Number.isFinite(v) ? fmtPct(v) : t('jc.na'));
const fmtBe = (v: number) => (Number.isFinite(v) ? fmtYear(Math.round(v)) : t('jc.notReached'));
const fmtStep = (v: number, total: boolean) =>
  total || v < 0 || Math.abs(v) < 0.005 ? fmtMultiple(v) : `+${fmtMultiple(v)}`;

function storyText(l: StoryLine): string {
  switch (l.key) {
    case 'trough':
      return t('jc.w.trough', { year: fmtYear(l.year), value: fmtSignedMoney(l.value) });
    case 'breakEven':
      return t('jc.w.be', { year: fmtYear(l.year) });
    case 'noBreakEven':
      return t('jc.w.noBe');
    case 'grossNet':
      return t('jc.w.grossNet', {
        gross: fmtMultiple(l.gross),
        net: fmtMultiple(l.net),
        fees: fmtMoney(l.fees),
        carry: fmtMoney(l.carry),
      });
    case 'noCarry':
      return t('jc.w.noCarry', {
        gross: fmtMultiple(l.gross),
        net: fmtMultiple(l.net),
        fees: fmtMoney(l.fees),
      });
    default:
      return t(l.deeper ? 'jc.w.deeper' : 'jc.w.shallower', { delta: fmtMoney(l.delta) });
  }
}

export default function JCurveLab({ fullPage, tab }: JCurveLabProps): JSX.Element {
  const [inp, setInp] = useState<JcInputs>({ ...JC_BASE });
  const [view, setView] = useState<JcView>(tab === 'brutto' || tab === 'gross' ? 'gross' : 'net');
  const base = useMemo(() => simulateJc(JC_BASE), []);
  const r = useMemo(
    () => simulateJc(inp),
    [inp.first, inp.rest, inp.bow, inp.growth, inp.life, inp.fee],
  );
  const s = r.summary;
  const scenario = matchScenario(inp);
  const rm = usePrefersReducedMotion();
  const stats = curveStats(viewSeries(r, view).cum);
  const steps = useMemo(() => grossToNetBridge(r), [r]);

  // one flat frame for the chart and the bridge: morphs on a scenario or view change
  const target = useMemo(() => packFrame(jcFrame(r, base, view)), [r, base, view]);
  const f = unpackFrame(useTween(target, 900, rm));

  const set = <K extends keyof JcInputs>(key: K, v: number) =>
    setInp((prev) => ({ ...prev, [key]: v }));

  // chart geometry (1 SVG unit = 1 CSS pixel)
  const wrapRef = useRef<HTMLDivElement>(null);
  const width = Math.max(260, Math.round(useElementWidth(wrapRef, 720)));
  const narrow = width < 520;
  const height = Math.round(clamp(width * (narrow ? 0.92 : 0.56), 280, 420));
  const area = plotArea(width, height, {
    top: 14,
    right: 10,
    bottom: 28,
    left: narrow ? 38 : 46,
  });
  const life = Math.max(1, f.life);
  const sx = scaleLinear([0, life], [area.x0, area.x1]);
  // frames are padded flat to JC_MAX_LIFE years; draw up to the (tweened) fund life
  const cumData = partialLine(monotoneSample(f.cum, 12), life);
  const ghostData = partialLine(monotoneSample(f.ghost, 12), life);
  const low = minPoint(cumData);
  const trYear = fmtYear(stats.troughYear, true);
  const trLines = narrow
    ? [t('jc.trough', { year: trYear }), fmtSignedMoney(stats.troughValue)]
    : [t('jc.troughFull', { year: trYear, value: fmtSignedMoney(stats.troughValue) })];
  // room below the trough for its label (on the tweened curve, so a morph stays smooth)
  const lo = padBelow(f.lo, f.hi, low ? low[1] : 0, 8 + trLines.length * 13, area.y1 - area.y0);
  const sy = scaleLinear([lo, f.hi], [area.y1, area.y0]);
  const px = (pts: Point[]): Point[] => pts.map(([x, y]) => [sx(x), sy(y)]);
  const curvePx = px(cumData);
  const curveD = linePath(curvePx);
  const ghostD = linePath(px(ghostData));
  const ticks = niceTicks(lo, f.hi, 5).filter((v) => v >= f.lo - 1e-6);
  const tickStep = ticks.length > 1 ? ticks[1]! - ticks[0]! : 1e6;
  const uid = useId();
  const clipId = `jc-clip-${uid}`;
  // year under the cursor: tip with the derivation, crosshair and a dot on the curve
  const nYears = r.rows.length;
  const cur = useChartCursor(nYears);
  const atBase = sameInputs(inp, JC_BASE);
  const colW = sx(1) - sx(0);
  const yi = cur.index;
  const tip = yi !== null ? jcYearTip(r, view, yi) : null;
  const anchor: Box | null =
    yi !== null ? { x: sx(yi + 1) - colW / 2, y: area.y0, w: colW, h: area.y1 - area.y0 } : null;
  const cumNow = viewSeries(r, view).cum;

  // markers on the drawn (tweened) curve, texts from the target result
  const beX = zeroCrossing(cumData);
  const labelArea = { ...area, y1: area.y1 + 2 };
  const trLabel = low
    ? placeLabel({
        ax: sx(low[0]),
        ay: sy(low[1]),
        w: Math.max(...trLines.map((l) => monoWidth(l, 11))),
        h: trLines.length * 13,
        area: labelArea,
        avoidLine: curvePx,
        prefer: 'below',
      })
    : null;
  const beText = stats.breakEvenYear
    ? t('jc.be', { year: fmtYear(stats.breakEvenYear, true) })
    : null;
  const beLabel =
    beX !== null && beText
      ? placeLabel({
          ax: sx(beX),
          ay: sy(0),
          w: monoWidth(beText, 11),
          h: 13,
          area: labelArea,
          avoid: trLabel ? ([trLabel.box] as Box[]) : [],
          avoidLine: curvePx,
          prefer: 'below',
        })
      : null;

  const aria = t('jc.aria', {
    view: t(view === 'net' ? 'jc.view.net' : 'jc.view.gross'),
    life: fmtYears(r.rows.length),
    troughYear: fmtYear(stats.troughYear),
    troughValue: fmtSignedMoney(stats.troughValue),
    be: stats.breakEvenYear ? fmtYear(stats.breakEvenYear) : t('jc.notReached'),
    tvpi: fmtMultiple(s.netTvpi),
    irr: fmtIrr(s.netIrr ?? Number.NaN),
  });

  const net = view === 'net';
  const chart = (
    <div class="jc-chart">
      <div class="jc-chart-head">
        <ul class="jc-legend" aria-label={t('jc.legend')}>
          <li>
            <span class="jc-sw jc-sw-out" aria-hidden="true" />
            {t(net ? 'jc.legend.outNet' : 'jc.legend.outGross')}
          </li>
          <li>
            <span class="jc-sw jc-sw-back" aria-hidden="true" />
            {t(net ? 'jc.legend.backNet' : 'jc.legend.backGross')}
          </li>
          <li>
            <span class="jc-sw jc-sw-curve" aria-hidden="true" />
            {t('jc.legend.curve')}
          </li>
          <li class={atBase ? 'is-off' : undefined} aria-hidden={atBase ? 'true' : undefined}>
            <span class="jc-sw jc-sw-ghost" aria-hidden="true" />
            {t('jc.legend.ghost')}
          </li>
        </ul>
        <Choice<JcView>
          variant="segmented"
          size="sm"
          label={t('jc.view')}
          value={view}
          onChange={setView}
          items={[
            { id: 'net', label: t('jc.view.net') },
            { id: 'gross', label: t('jc.view.gross') },
          ]}
        />
      </div>
      <div ref={wrapRef} class="jc-svg-wrap">
        <ChartFrame
          cursor={cur}
          label={t('jc.chartGroup')}
          vbW={width}
          vbH={height}
          tip={tip}
          anchor={anchor}
        >
          <svg
            data-ct-svg
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            role="img"
            aria-label={aria}
          >
            <defs>
              <clipPath id={clipId}>
                <rect x={area.x0} y={0} width={area.x1 - area.x0 + 1} height={height} />
              </clipPath>
            </defs>
            <g aria-hidden="true">
              {ticks.map((v) => (
                <g key={v}>
                  <line
                    class={Math.abs(v) < 1e-6 ? 'zero-line' : 'grid-line'}
                    x1={area.x0}
                    x2={area.x1}
                    y1={sy(v)}
                    y2={sy(v)}
                  />
                  <text class="tick" x={area.x0 - 8} y={sy(v) + 4} text-anchor="end">
                    {axisMio(v, tickStep)}
                  </text>
                </g>
              ))}
              <text class="axis-label jc-unit" x={area.x0 + 6} y={area.y0 + 12}>
                {t('jc.unit')}
              </text>
            </g>
            <g clip-path={`url(#${clipId})`}>
              <g class="jc-bars-out">
                {f.out.map((v, i) => {
                  const b = columnBar(i + 1, -v, sx, sy, 0.5, 30);
                  return b.h > 0.05 ? (
                    <rect
                      key={i}
                      {...markProps(cur, i)}
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={2}
                    />
                  ) : null;
                })}
              </g>
              <g class="jc-bars-back">
                {f.back.map((v, i) => {
                  const b = columnBar(i + 1, v, sx, sy, 0.5, 30);
                  return b.h > 0.05 ? (
                    <rect
                      key={i}
                      {...markProps(cur, i)}
                      x={b.x}
                      y={b.y}
                      width={b.w}
                      height={b.h}
                      rx={2}
                    />
                  ) : null;
                })}
              </g>
              {!atBase && <path class="jc-ghost ghost-line ghost-in" data-ghost="" d={ghostD} />}
              <path class="jc-curve-glow" d={curveD} />
              <path class="jc-curve" d={curveD} />
            </g>
            {low && trLabel && (
              <g class="jc-mark">
                <circle class="jc-mark-dot" cx={sx(low[0])} cy={sy(low[1])} r={4.5} />
                <text
                  class="jc-mark-label"
                  x={trLabel.x}
                  y={trLabel.y}
                  text-anchor={trLabel.anchor}
                >
                  {trLines.map((l, i) => (
                    <tspan key={i} x={trLabel.x} dy={i === 0 ? 0 : 13}>
                      {l}
                    </tspan>
                  ))}
                </text>
              </g>
            )}
            {beX !== null && beLabel && beText && (
              <g class="jc-be">
                <circle class="jc-be-dot" cx={sx(beX)} cy={sy(0)} r={4.5} />
                <text class="jc-be-label" x={beLabel.x} y={beLabel.y} text-anchor={beLabel.anchor}>
                  {beText}
                </text>
              </g>
            )}
            <g aria-hidden="true">
              {yearTicks(Math.round(life), area.x1 - area.x0, 30).map((y) => (
                <text key={y} class="tick" x={sx(y)} y={area.y1 + 19} text-anchor="middle">
                  {fmtYear(y, true)}
                </text>
              ))}
            </g>
            {yi !== null && cumNow[yi] !== undefined && (
              <g aria-hidden="true">
                <line class="ct-cross" x1={sx(yi + 1)} x2={sx(yi + 1)} y1={area.y0} y2={area.y1} />
                <circle class="jc-tip-dot" cx={sx(yi + 1)} cy={sy(cumNow[yi]!)} r={4.5} />
              </g>
            )}
            {Array.from({ length: nYears }, (_, i) => (
              <HitRect
                key={`h${i}`}
                i={i}
                x={sx(i + 1) - colW / 2}
                y={area.y0}
                w={colW}
                h={area.y1 - area.y0}
              />
            ))}
          </svg>
        </ChartFrame>
      </div>
    </div>
  );

  const controls = (
    <>
      <LabSlider
        id="jc-first"
        label={t('jc.first')}
        {...JC_RANGES.first}
        value={inp.first}
        valueText={fmtPct(inp.first, 0)}
        base={JC_BASE.first}
        baseText={fmtPct(JC_BASE.first, 0)}
        hint={t('jc.firstHint', { second: fmtPctAuto(secondRate(inp.first)) })}
        onInput={(v) => set('first', v)}
      />
      <LabSlider
        id="jc-rest"
        label={t('jc.rest')}
        {...JC_RANGES.rest}
        value={inp.rest}
        valueText={fmtPct(inp.rest, 0)}
        base={JC_BASE.rest}
        baseText={fmtPct(JC_BASE.rest, 0)}
        disabled={inp.first >= 0.5}
        hint={inp.first >= 0.5 ? t('jc.restOff', { limit: fmtPct(0.5, 0) }) : t('jc.restHint')}
        onInput={(v) => set('rest', v)}
      />
      <LabSlider
        id="jc-bow"
        label={t('jc.bow')}
        {...JC_RANGES.bow}
        value={inp.bow}
        valueText={fmtNumber(inp.bow, 'de', { digits: 1 })}
        base={JC_BASE.bow}
        baseText={fmtNumber(JC_BASE.bow, 'de', { digits: 1 })}
        hint={t('jc.bowHint')}
        onInput={(v) => set('bow', v)}
      />
      <LabSlider
        id="jc-growth"
        label={t('jc.growth')}
        {...JC_RANGES.growth}
        value={inp.growth}
        valueText={fmtPct(inp.growth, 1)}
        base={JC_BASE.growth}
        baseText={fmtPct(JC_BASE.growth, 1)}
        onInput={(v) => set('growth', v)}
      />
      <LabSlider
        id="jc-life"
        label={t('jc.life')}
        {...JC_RANGES.life}
        value={inp.life}
        valueText={fmtYears(inp.life)}
        base={JC_BASE.life}
        baseText={fmtYears(JC_BASE.life)}
        onInput={(v) => set('life', Math.round(v))}
      />
      <LabSlider
        id="jc-fee"
        label={t('jc.fee')}
        {...JC_RANGES.fee}
        value={inp.fee}
        valueText={fmtPct(inp.fee, 1)}
        base={JC_BASE.fee}
        baseText={fmtPct(JC_BASE.fee, 1)}
        hint={t('jc.feeHint', {
          years: EXAMPLE_FUND.investPeriod,
          post: fmtPctAuto(jcParams(inp).feePost),
          baseIp: fmtPct(EXAMPLE_FUND.feeIp, 1),
          basePost: fmtPct(EXAMPLE_FUND.feePost, 1),
        })}
        onInput={(v) => set('fee', v)}
      />
    </>
  );

  const commitment = EXAMPLE_FUND.commitment;
  const s0 = base.summary;
  const bStats = curveStats(viewSeries(base, view).cum);
  const kpis: KpiDef[] = [
    {
      id: 'trough',
      label: t(net ? 'jc.k.trough' : 'jc.k.troughGross'),
      value: stats.troughValue,
      format: (v) => fmtSignedMoney(v),
      sub: fmtYear(stats.troughYear),
      base: bStats.troughValue,
      delta: signedDelta((v) => fmtMoney(v)),
      better: 'up',
    },
    {
      id: 'breakeven',
      label: t(net ? 'jc.k.be' : 'jc.k.beGross'),
      value: stats.breakEvenYear ?? Number.NaN,
      format: fmtBe,
      tone: stats.breakEvenYear === null ? 'bad' : 'good',
      base: bStats.breakEvenYear ?? Number.NaN,
      delta: signedDelta((v) => fmtYears(Math.round(v))),
      better: 'down',
    },
    {
      id: 'tvpi',
      label: t('jc.k.tvpi'),
      value: s.netTvpi,
      format: (v) => fmtMultiple(v),
      sub: t('jc.k.gross', { value: fmtMultiple(s.grossMoic) }),
      tone: 'lp',
      base: s0.netTvpi,
      better: 'up',
    },
    {
      id: 'irr',
      label: t('jc.k.irr'),
      value: s.netIrr ?? Number.NaN,
      format: fmtIrr,
      sub: t('jc.k.gross', { value: fmtIrr(s.grossIrr ?? Number.NaN) }),
      tone: 'lp',
      base: s0.netIrr ?? Number.NaN,
      delta: (d) => fmtPp(d),
      better: 'up',
    },
    {
      id: 'fees',
      label: t('jc.k.fees'),
      value: s.fees,
      format: (v) => fmtMoney(v),
      sub: t('jc.k.share', { value: fmtPct(s.fees / commitment) }),
      base: s0.fees,
      better: 'down',
    },
    {
      id: 'carry',
      label: t('jc.k.carry'),
      value: s.carry,
      format: (v) => fmtMoney(v),
      sub: t('jc.k.share', { value: fmtPct(s.carry / commitment) }),
      tone: 'gp',
      base: s0.carry,
    },
  ];

  // gross-to-net bridge: rows with floating bars on a shared multiple axis (tweened levels)
  const bmax = Math.max(0.5, f.bridgeMax);
  const pct = (v: number) => `${(clamp(v, 0, bmax) / bmax) * 100}%`;
  const bridgeAria = t('jc.bridgeAria', {
    steps: steps
      .filter((st) => st.visible)
      .map((st) => `${t(BRIDGE_LABEL[st.id])} ${fmtStep(st.value, st.total)}`)
      .join('; '),
  });
  const bridge = (
    <div class="jc-bridge">
      <div class="jc-bridge-head">
        <p class="jc-bridge-title">{t('jc.bridge')}</p>
        <p class="jc-bridge-unit">
          {t('jc.bridgeUnit')}
          <span class="jc-bridge-back">{t('jc.bridgeBack', { one: fmtMultiple(1, 1) })}</span>
        </p>
      </div>
      <div class="jc-bridge-rows" role="img" aria-label={bridgeAria}>
        {steps.map((st, i) => {
          if (!st.visible) return null;
          const [from, to] = f.bridge[i] ?? [0, 0];
          const lo = Math.min(from, to);
          const hi = Math.max(from, to);
          const shown = st.total ? to : to - from;
          const kind = st.total ? 'total' : shown < 0 ? 'neg' : 'pos';
          return (
            <div key={st.id} class={`jc-bridge-row is-${kind}`} data-step={st.id}>
              <span class="jc-bridge-label">{t(BRIDGE_LABEL[st.id])}</span>
              <span class="jc-bridge-track">
                <span class="jc-bridge-ref" style={{ left: pct(1) }} />
                <span class="jc-bridge-bar" style={{ left: pct(lo), width: pct(hi - lo) }} />
                {st.id !== 'net' && <span class="jc-bridge-link" style={{ left: pct(to) }} />}
              </span>
              <span class="jc-bridge-value">{fmtStep(shown, st.total)}</span>
            </div>
          );
        })}
        <div class="jc-bridge-row jc-bridge-axis" aria-hidden="true">
          <span class="jc-bridge-label" />
          <span class="jc-bridge-track">
            {bridgeTicks(bmax).map((v) => (
              <span
                key={v}
                class={`jc-bridge-tick ${Math.abs(v - 1) < 1e-9 ? 'is-one' : ''}`}
                style={{ left: pct(v) }}
              >
                {`${fmtNumber(v, 'de', { digits: 1 })}${TIMES}`}
              </span>
            ))}
          </span>
          <span class="jc-bridge-value" />
        </div>
      </div>
      <p class="jc-bridge-note">{t('jc.bridgeNote')}</p>
    </div>
  );

  const story = jcStory(r, base, view);
  const whatYouSee = (
    <>
      {story.map((l) => (
        <p key={l.key}>{storyText(l)}</p>
      ))}
    </>
  );

  const table = (
    <table class="data-table">
      <caption class="jc-caption">{t('jc.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('jc.th.year')}</th>
          <th scope="col">{t('jc.th.call')}</th>
          <th scope="col">{t('jc.th.fee')}</th>
          <th scope="col">{t('jc.th.dist')}</th>
          <th scope="col">{t('jc.th.carry')}</th>
          <th scope="col">{t('jc.th.cumNet')}</th>
          <th scope="col">{t('jc.th.cumGross')}</th>
          <th scope="col">{t('jc.th.tvpi')}</th>
        </tr>
      </thead>
      <tbody>
        {r.rows.map((row) => (
          <tr key={row.t}>
            <th scope="row">{fmtYear(row.t)}</th>
            <td>{fmtNumber(row.call)}</td>
            <td>{fmtNumber(row.fee)}</td>
            <td>{fmtNumber(row.lpDist)}</td>
            <td>{fmtNumber(row.gpCarry)}</td>
            <td>{fmtNumber(row.cumNet)}</td>
            <td>{fmtNumber(row.grossCum)}</td>
            <td>{fmtMultiple(row.tvpi)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <LabShell
      id="j-kurve"
      family="mechanik"
      title={t('jc.title')}
      eyebrow={t('jc.eyebrow', { commitment: fmtMoney(commitment) })}
      scenarios={
        <Choice<JcScenarioId>
          label={t('jc.scenarios')}
          value={scenario}
          onChange={(id) => {
            const sc = JC_SCENARIOS.find((x) => x.id === id);
            if (sc) setInp({ ...sc.inputs });
          }}
          custom
          onReset={() => setInp({ ...JC_BASE })}
          items={JC_SCENARIOS.map((x) => ({
            id: x.id,
            label: t(SCENARIO_LABEL[x.id]),
            title: scenarioTitle(x.id, x.inputs),
          }))}
        />
      }
      controls={controls}
      chart={chart}
      kpis={<KpiRow items={kpis} label={t('jc.kpis')} />}
      extra={bridge}
      whatYouSee={whatYouSee}
      table={table}
      fullPage={fullPage}
    />
  );
}
