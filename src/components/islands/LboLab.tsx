/**
 * LBO-Labor (docs/MASTER_PROMPT.md §8.3, docs/design/C-Labor.dc.html): six sliders on the left,
 * the value-creation bridge Equity rein → Wachstum → Multiple → Entschuldung → Equity raus on
 * the right, KPI tiles below. The bars grow with a spring on a scenario or display switch and
 * follow the sliders at once. Toggle «absolut / Anteil an der Wertsteigerung»; warning chip
 * above 6× leverage; a wiped-out equity shows the gap the lenders bear.
 *
 * Numbers: lbo() of src/lib/pm via src/lib/labs/lbo.ts.
 */
import type { JSX } from 'preact';
import { useId, useMemo, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { useElementWidth, usePrefersReducedMotion } from '@/components/ui/hooks';
import { lbo as dict } from '@/i18n/dict/lbo';
import { translator } from '@/i18n/types';
import { fmtMio, fmtMultiple, fmtNumber, fmtPct, fmtYears } from '@/lib/format';
import { EXAMPLE_COMPANY, lbo, type BridgeKey, type LboParams, type LboResult } from '@/lib/pm';
import { splitLabel } from '@/lib/labs/rendite-kit';
import {
  LBO_RANGES,
  LBO_SCENARIOS,
  LBO_SCENARIO_IDS,
  MORE_LEVERAGE,
  arrayToFrame,
  bridge,
  bridgeGeometry,
  bridgeObstacles,
  effectiveLeverage,
  isLboBase,
  lboCallouts,
  lboTip,
  multipleFlat,
  LBO_BASE,
  geometryToArray,
  leverageCapped,
  lboStory,
  matchLboScenario,
  valueCreation,
  type Bridge,
  type BridgeMode,
  type LboScenarioId,
} from '@/lib/labs/lbo';
import { useSpringArray } from './useSpringArray';
import { tLab } from '@/components/lab/labText';
import { HIGH_LEVERAGE } from '@/lib/pm';
import { fmtPp } from '@/lib/format';
import {
  ChartCallout,
  ChartFrame,
  HitRect,
  markProps,
  useChartCursor,
} from '@/components/lab/ChartTip';
import { SvgGhostKey } from '@/components/lab/GhostLegend';
import type { Box } from '@/lib/labs/chart-tip';
import '@/styles/labs/lbo.css';

const t = translator(dict, 'de');

export interface LboLabProps {
  fullPage?: boolean;
  /** Initial bridge display: 'abs' (default) or 'share'. */
  tab?: string;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const num1 = (v: number, sign = false) => fmtNumber(v, 'de', { digits: 1, sign });

/** Value label of a bar in the current display. */
function valueLabel(b: Bridge, i: number): string | null {
  const bar = b.bars[i]!;
  if (b.mode === 'share') {
    if (bar.key === 'equityIn') return null;
    return fmtPct(bar.value, 0, bar.kind === 'delta');
  }
  return num1(bar.value, bar.kind === 'delta');
}

function categoryLabel(key: BridgeKey, mode: Bridge['mode'], broken: boolean): string {
  if (key === 'equityOut' && mode === 'share') {
    return broken ? t('lbo.bar.totalBreak') : t('lbo.bar.total');
  }
  if (key === 'delever') return broken ? t('lbo.bar.deleverBreak') : t('lbo.bar.delever');
  return t(`lbo.bar.${key}`);
}

const BAR_CLASS: Record<BridgeKey, string> = {
  equityIn: 'lbo-total',
  growth: 'lbo-growth',
  multiple: 'lbo-multiple',
  delever: 'lbo-delever',
  equityOut: 'lbo-total',
};

interface BridgeChartProps {
  b: Bridge;
  animKey: string;
  rm: boolean;
  label: string;
  p: LboParams;
  r: LboResult;
  /** Base-case result and bridge (null at base: no ghost). */
  base: LboResult | null;
}

function BridgeChart(props: BridgeChartProps): JSX.Element {
  const { b, r } = props;
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const width = useElementWidth(ref, 680);
  const cur = useChartCursor(b.bars.length);
  const share = b.mode === 'share';
  const tickLabel = (v: number) => (share ? fmtPct(v, 0) : fmtNumber(v, 'de', { digits: 0 }));
  const ghostBridge = props.base ? bridge(props.base, b.mode) : null;
  const ghost = ghostBridge && ghostBridge.mode === b.mode ? ghostBridge : null;
  const g = bridgeGeometry(b, width, tickLabel, ghost);
  const f = arrayToFrame(useSpringArray(geometryToArray(g), props.animKey, props.rm));
  const right = g.width - 6;
  const catFont = 11;
  const valueFont = g.narrow ? 12 : 14;
  const flat = b.mode === 'abs' && multipleFlat(r) && !r.equityWipedOut;
  const labels = b.bars.map((_, i) => valueLabel(b, i));
  const callouts = lboCallouts(
    r,
    b.mode,
    g,
    f,
    bridgeObstacles(g, f, labels, valueFont),
    props.base,
  );
  const idx = cur.index;
  const tip = idx !== null ? lboTip(props.p, r, b.mode, idx, props.base) : null;
  let anchor: Box | null = null;
  if (idx !== null) {
    const geo = g.bars[idx]!;
    const fr = f.bars[idx]!;
    // the value label belongs to the mark: the tip keeps clear of it too
    const top = geo.labelSide === 'above' ? fr.top - 24 : fr.top;
    const bottom = geo.labelSide === 'below' ? fr.bottom + 22 : fr.bottom;
    anchor = { x: geo.x, y: top, w: geo.w, h: bottom - top };
  }
  // no room for the warning callout (narrow chart): the chip above the chart says it
  const levChip = r.leverageWarning && !callouts.some((c) => c.id === 'leverage');
  return (
    <div ref={ref} class="lbo-bridge">
      {levChip && (
        <p class="lab-warn lbo-warn-row" data-warn="leverage">
          <WarnIcon />
          {t('lbo.warn')}
        </p>
      )}
      <ChartFrame
        cursor={cur}
        label={t('lbo.chartGroup')}
        vbW={g.width}
        vbH={g.height}
        tip={tip}
        anchor={anchor}
      >
        <svg
          data-ct-svg
          viewBox={`0 0 ${g.width} ${g.height}`}
          width={g.width}
          height={g.height}
          role="img"
          aria-label={props.label}
        >
          <defs>
            <pattern
              id={`lbo-hatch-${uid}`}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line x1="0" y1="0" x2="0" y2="6" class="lbo-hatch-line" />
            </pattern>
          </defs>
          <rect
            class="lbo-plot-frame"
            x={g.padL - 6}
            y={g.plotTop - 14}
            width={right - g.padL + 12}
            height={g.plotBottom - g.plotTop + 14}
            rx={12}
          />
          <text class="axis-label" x={0} y={12}>
            {share ? t('lbo.unitShare') : t('lbo.unitAbs')}
          </text>
          {g.ghost && !(share && g.narrow) && <SvgGhostKey x={right} y={12} />}
          {g.ticks.map((v) => (
            <g key={v}>
              {Math.abs(v) > 1e-9 && (
                <line class="grid-line" x1={g.padL} x2={right} y1={g.y(v)} y2={g.y(v)} />
              )}
              <text class="tick" x={g.padL - 8} y={g.y(v) + 4} text-anchor="end">
                {tickLabel(v)}
              </text>
            </g>
          ))}
          <line class="zero-line" x1={g.padL} x2={right} y1={f.zeroY} y2={f.zeroY} />
          {/* base case as a dashed outline behind the live bars */}
          {g.ghost && (
            <g class="ghost-in lbo-ghost" data-ghost="">
              {g.ghost.map((gb, i) => {
                const geo = g.bars[i]!;
                const h = gb.bottom - gb.top;
                if (h < 1) return null;
                return (
                  <rect
                    key={i}
                    class="ghost-bar"
                    x={geo.x - 3}
                    y={gb.top}
                    width={geo.w + 6}
                    height={h}
                    rx={5}
                  />
                );
              })}
            </g>
          )}
          {/* connectors between the bars at the running total */}
          {b.bars.slice(0, -1).map((bar, i) => {
            const a = g.bars[i]!;
            const c = g.bars[i + 1]!;
            const fr = f.bars[i]!;
            const yc = bar.to >= bar.from ? fr.top : fr.bottom;
            return (
              <line key={bar.key} class="lbo-connector" x1={a.x + a.w} x2={c.x} y1={yc} y2={yc} />
            );
          })}
          {b.gap && (
            <g>
              <rect
                class="lbo-gap"
                x={g.bars[4]!.x}
                y={f.gap.top}
                width={g.bars[4]!.w}
                height={Math.max(0, f.gap.bottom - f.gap.top)}
                fill={`url(#lbo-hatch-${uid})`}
                rx={4}
              />
              <text
                class="lbo-value lbo-value-neg"
                x={g.bars[4]!.x + g.bars[4]!.w / 2}
                y={f.gap.bottom + 16}
                text-anchor="middle"
              >
                {t('lbo.gap', { v: num1(b.gap.from) })}
              </text>
            </g>
          )}
          {b.bars.map((bar, i) => {
            const geo = g.bars[i]!;
            const fr = f.bars[i]!;
            const neg = bar.kind === 'delta' && bar.to < bar.from;
            const cls = neg ? 'lbo-neg' : BAR_CLASS[bar.key];
            const h = Math.max(0, fr.bottom - fr.top);
            const label = labels[i];
            const cx = geo.x + geo.w / 2;
            const ly = geo.labelSide === 'above' ? fr.top - 8 : fr.bottom + 16;
            const lines = splitLabel(
              categoryLabel(bar.key, b.mode, true),
              g.slot - 2,
              catFont,
              !g.narrow,
            );
            const isFlat = flat && bar.key === 'multiple';
            const mid = (fr.top + fr.bottom) / 2;
            return (
              <g key={bar.key} data-bar={bar.key} {...markProps(cur, i)}>
                {isFlat ? (
                  <rect
                    class="lbo-bar lbo-flat ct-target"
                    x={geo.x}
                    y={mid - 5}
                    width={geo.w}
                    height={10}
                    rx={5}
                  />
                ) : (
                  <rect
                    class={`lbo-bar ${cls} ct-target ${bar.key === 'equityOut' ? 'lbo-result' : ''}`}
                    x={geo.x}
                    y={fr.top}
                    width={geo.w}
                    height={h}
                    rx={Math.min(6, h / 2)}
                  />
                )}
                {label && (
                  <text
                    class={`lbo-value ${neg ? 'lbo-value-neg' : ''}`}
                    x={cx}
                    y={isFlat ? mid - 11 : ly}
                    text-anchor="middle"
                  >
                    {label}
                  </text>
                )}
                {lines.map((ln, k) => (
                  <text
                    key={k}
                    class={`lbo-cat ${g.narrow ? 'is-narrow' : ''}`}
                    x={cx}
                    y={g.catY + k * 13}
                    text-anchor="middle"
                  >
                    {ln}
                  </text>
                ))}
              </g>
            );
          })}
          {callouts.map((c) => (
            <ChartCallout key={c.id} id={c.id} c={c.c} tone={c.tone} />
          ))}
          {idx !== null && (
            <line
              class="ct-cross"
              x1={g.bars[idx]!.x + g.bars[idx]!.w / 2}
              x2={g.bars[idx]!.x + g.bars[idx]!.w / 2}
              y1={g.plotTop - 10}
              y2={g.plotBottom}
            />
          )}
          {b.bars.map((_, i) => (
            <HitRect
              key={i}
              i={i}
              x={g.padL + g.slot * i}
              y={g.plotTop - 14}
              w={g.slot}
              h={g.plotBottom - g.plotTop + 30}
            />
          ))}
        </svg>
      </ChartFrame>
    </div>
  );
}

function chartLabel(b: Bridge, r: LboResult): string {
  const ret = { moic: fmtMultiple(r.moic), irr: fmtPct(r.irr) };
  if (b.mode === 'share') {
    const vc = valueCreation(r);
    const s = vc.shares!;
    return t('lbo.chartLabelShare', {
      total: fmtMio(vc.total * 1e6, 'USD', 1),
      growth: fmtPct(s.growth),
      multiple: fmtPct(s.multiple),
      delever: fmtPct(s.delever),
      ...ret,
    });
  }
  const base = {
    eq0: num1(r.eq0),
    growth: num1(r.growth, true),
    multiple: num1(r.multiple, true),
    delever: num1(r.delever, true),
    eqT: num1(r.eqT),
  };
  if (b.gap) return t('lbo.chartLabelWiped', { ...base, gap: num1(b.gap.from) });
  return t('lbo.chartLabel', { ...base, ...ret });
}

function WarnIcon(): JSX.Element {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" class="lbo-warn-icon">
      <path d="M12 3.5L21.5 20H2.5Z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </svg>
  );
}

export default function LboLab(props: LboLabProps): JSX.Element {
  const [p, setP] = useState<LboParams>({ ...EXAMPLE_COMPANY });
  const [mode, setMode] = useState<BridgeMode>(props.tab === 'share' ? 'share' : 'abs');
  const [anim, setAnim] = useState(0);
  const rm = usePrefersReducedMotion();
  const r = useMemo(() => lbo(p), [p.ebitda0, p.mIn, p.lev, p.g, p.mOut, p.years, p.paydown]);
  const b = bridge(r, mode);
  const scenario = matchLboScenario(p);
  const atBase = isLboBase(p);
  const baseResult = useMemo(() => lbo(LBO_BASE), []);
  const set = (patch: Partial<LboParams>) => setP((prev) => ({ ...prev, ...patch }));
  const pick = (id: LboScenarioId) => {
    setP({ ...LBO_SCENARIOS[id] });
    setAnim((a) => a + 1);
  };
  const B = LBO_SCENARIOS.base;
  const r0 = useMemo(() => lbo(B), [B]);
  const capped = leverageCapped(p, r);
  const shareMissing = mode === 'share' && b.mode !== 'share';
  const scenarioLabel = (id: LboScenarioId) => {
    if (id === 'multipleDown') {
      const s = LBO_SCENARIOS[id];
      return t('lbo.sc.multipleDown', { delta: fmtMultiple(s.mOut - s.mIn, 0) });
    }
    if (id === 'moreLeverage')
      return t('lbo.sc.moreLeverage', { lev: fmtMultiple(MORE_LEVERAGE, 1) });
    return id === 'base' ? t('lbo.sc.base') : t('lbo.sc.noGrowth');
  };
  const kpis: KpiDef[] = [
    {
      id: 'moic',
      label: t('lbo.kpi.moic'),
      value: r.moic,
      format: (v) => fmtMultiple(v),
      base: r0.moic,
      better: 'up',
      sub: t('lbo.kpi.moicSub', {
        from: fmtNumber(r.eq0, 'de', { digits: 0 }),
        to: fmtNumber(r.eqT, 'de', { digits: 0 }),
      }),
    },
    {
      id: 'irr',
      label: t('lbo.kpi.irr'),
      value: r.irr,
      format: (v) => fmtPct(v),
      base: r0.irr,
      delta: (d) => fmtPp(d),
      better: 'up',
      sub: t('lbo.kpi.irrSub', { years: fmtYears(p.years) }),
      tone: r.irr < 0 ? 'bad' : 'good',
    },
    {
      id: 'ev',
      label: t('lbo.kpi.ev'),
      value: r.evT,
      format: (v) => num1(v),
      base: r0.evT,
      better: 'up',
      sub: t('lbo.kpi.unit'),
    },
    {
      id: 'debt',
      label: t('lbo.kpi.debt'),
      value: r.debtT,
      format: (v) => num1(v),
      base: r0.debtT,
      better: 'down',
      sub: t('lbo.kpi.unit'),
    },
  ];
  const vc = valueCreation(r);
  return (
    <LabShell
      id="lbo"
      family="rendite"
      title={t('lbo.title')}
      fullPage={props.fullPage}
      eyebrow={t('lbo.eyebrow', { ebitda: fmtMio(p.ebitda0 * 1e6, 'USD', 0) })}
      scenarios={
        <Choice<LboScenarioId>
          label={t('lbo.scenarios')}
          value={scenario}
          onChange={pick}
          custom
          onReset={() => pick('base')}
          items={LBO_SCENARIO_IDS.map((id) => ({ id, label: scenarioLabel(id) }))}
        />
      }
      controls={
        <>
          <LabSlider
            id="lbo-min"
            label={t('lbo.mIn')}
            value={p.mIn}
            min={LBO_RANGES.mIn.min}
            max={LBO_RANGES.mIn.max}
            step={LBO_RANGES.mIn.step}
            valueText={fmtMultiple(p.mIn, 1)}
            onInput={(v) => set({ mIn: round1(v) })}
            base={B.mIn}
            baseText={fmtMultiple(B.mIn, 1)}
          />
          <LabSlider
            id="lbo-lev"
            label={t('lbo.lev')}
            value={p.lev}
            min={LBO_RANGES.lev.min}
            max={LBO_RANGES.lev.max}
            step={LBO_RANGES.lev.step}
            valueText={t('lbo.levValue', { lev: fmtMultiple(p.lev, 1) })}
            onInput={(v) => set({ lev: round1(v) })}
            base={B.lev}
            baseText={fmtMultiple(B.lev, 1)}
            zones={[
              { from: HIGH_LEVERAGE, to: LBO_RANGES.lev.max, label: tLab('lab.mark.highLev') },
            ]}
            hint={
              capped
                ? t('lbo.levCapped', { lev: fmtMultiple(effectiveLeverage(p, r), 1) })
                : undefined
            }
          />
          <LabSlider
            id="lbo-g"
            label={t('lbo.g')}
            value={Math.round(p.g * 100)}
            min={LBO_RANGES.g.min * 100}
            max={LBO_RANGES.g.max * 100}
            step={LBO_RANGES.g.step * 100}
            valueText={fmtPct(p.g, 0, true)}
            onInput={(v) => set({ g: Math.round(v) / 100 })}
            base={Math.round(B.g * 100)}
            baseText={fmtPct(B.g, 0, true)}
            marks={[{ value: 0, label: fmtPct(0, 0) }]}
          />
          <LabSlider
            id="lbo-mout"
            label={t('lbo.mOut')}
            value={p.mOut}
            min={LBO_RANGES.mOut.min}
            max={LBO_RANGES.mOut.max}
            step={LBO_RANGES.mOut.step}
            valueText={fmtMultiple(p.mOut, 1)}
            onInput={(v) => set({ mOut: round1(v) })}
            base={B.mOut}
            baseText={fmtMultiple(B.mOut, 1)}
            marks={[{ value: p.mIn, label: tLab('lab.mark.entry') }]}
          />
          <LabSlider
            id="lbo-pay"
            label={t('lbo.paydown')}
            value={Math.round(p.paydown * 100)}
            min={LBO_RANGES.paydown.min * 100}
            max={LBO_RANGES.paydown.max * 100}
            step={LBO_RANGES.paydown.step * 100}
            valueText={t('lbo.paydownValue', { p: fmtPct(p.paydown, 0) })}
            hint={t('lbo.paydownHint')}
            onInput={(v) => set({ paydown: Math.round(v) / 100 })}
            base={Math.round(B.paydown * 100)}
            baseText={fmtPct(B.paydown, 0)}
          />
          <LabSlider
            id="lbo-years"
            label={t('lbo.years')}
            value={p.years}
            min={LBO_RANGES.years.min}
            max={LBO_RANGES.years.max}
            step={LBO_RANGES.years.step}
            valueText={fmtYears(p.years)}
            onInput={(v) => set({ years: Math.round(v) })}
            base={B.years}
            baseText={fmtYears(B.years)}
          />
        </>
      }
      chart={
        <div class="lbo-chart">
          <div class="lbo-chart-head">
            <Choice<BridgeMode>
              variant="segmented"
              size="sm"
              label={t('lbo.mode')}
              value={mode}
              onChange={(m) => {
                setMode(m);
                setAnim((a) => a + 1);
              }}
              items={[
                { id: 'abs', label: t('lbo.mode.abs') },
                { id: 'share', label: t('lbo.mode.share') },
              ]}
            />
            <div class="lbo-flags">
              {r.equityWipedOut && (
                <p class="lab-warn" data-warn="wiped">
                  <WarnIcon />
                  {t('lbo.wiped')}
                </p>
              )}
              {shareMissing && !r.equityWipedOut && (
                <p class="lab-warn" data-warn="share">
                  <WarnIcon />
                  {t('lbo.noShare')}
                </p>
              )}
            </div>
          </div>
          <BridgeChart
            b={b}
            animKey={`${anim}`}
            rm={rm}
            label={chartLabel(b, r)}
            p={p}
            r={r}
            base={atBase ? null : baseResult}
          />
        </div>
      }
      kpis={<KpiRow items={kpis} label={t('lbo.kpis')} />}
      whatYouSee={lboStory(p, r).map((s) => (
        <p key={s.key}>{t(s.key, s.vars)}</p>
      ))}
      table={
        <>
          <table class="data-table">
            <caption>{t('lbo.table.caption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('lbo.table.item')}</th>
                <th scope="col">{t('lbo.table.entry')}</th>
                <th scope="col">{t('lbo.table.exit')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{t('lbo.row.ebitda')}</th>
                <td>{num1(p.ebitda0)}</td>
                <td>{num1(r.ebitdaT)}</td>
              </tr>
              <tr>
                <th scope="row">{t('lbo.row.multiple')}</th>
                <td>{fmtMultiple(p.mIn, 1)}</td>
                <td>{fmtMultiple(p.mOut, 1)}</td>
              </tr>
              <tr>
                <th scope="row">{t('lbo.row.ev')}</th>
                <td>{num1(r.ev0)}</td>
                <td>{num1(r.evT)}</td>
              </tr>
              <tr>
                <th scope="row">{t('lbo.row.debt')}</th>
                <td>{num1(r.debt0)}</td>
                <td>{num1(r.debtT)}</td>
              </tr>
              <tr>
                <th scope="row">{t('lbo.row.equity')}</th>
                <td>{num1(r.eq0)}</td>
                <td>{num1(r.eqT)}</td>
              </tr>
            </tbody>
          </table>
          <table class="data-table lbo-table-bridge">
            <caption>
              {t('lbo.table.bridgeCaption')} ·{' '}
              {t('lbo.table.returns', { moic: fmtMultiple(r.moic), irr: fmtPct(r.irr) })}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('lbo.table.driver')}</th>
                <th scope="col">{t('lbo.table.value')}</th>
                <th scope="col">{t('lbo.table.share')}</th>
              </tr>
            </thead>
            <tbody>
              {(['growth', 'multiple', 'delever'] as const).map((k) => (
                <tr key={k}>
                  <th scope="row">{t(`lbo.bar.${k}`)}</th>
                  <td>{num1(r[k], true)}</td>
                  <td>{vc.shares ? fmtPct(vc.shares[k]) : t('lbo.noShare')}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">{t('lbo.table.sum')}</th>
                <td>{num1(vc.total, true)}</td>
                <td>{vc.shares ? fmtPct(1) : t('lbo.noShare')}</td>
              </tr>
            </tbody>
          </table>
        </>
      }
    />
  );
}
