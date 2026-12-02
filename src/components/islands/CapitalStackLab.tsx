/**
 * Kapitalstruktur-Stack (docs/MASTER_PROMPT.md §8.6, module 08) on the dark stage: the enterprise
 * value as a vertical stack (Equity on top, Mezzanine, Senior at the bottom). A fall in value
 * eats the stack from the top, drawn hatched, with the loss share per tranche. Next to it the
 * yield of the loan: base rate + spread = coupon, upfront fee, expected loss (PD × LGD) as a
 * grid of 200 loans, net yield. Toggle «Unitranche» merges Senior and Mezzanine with a blended
 * coupon. Every number comes from src/lib/pm via src/lib/labs/kapitalstruktur.ts.
 *
 * Motion: sliders follow instantly; a scenario lets the loss line slide down, the toggle
 * cross-fades the two debt tranches into one (useTween, instant under reduced motion).
 */
import type { JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { kapitalstruktur as dict } from '@/i18n/dict/kapitalstruktur';
import { translator } from '@/i18n/types';
import { fmtNumber, fmtPct, fmtPp, fmtYears } from '@/lib/format';
import { clamp, niceTicks, scaleLinear } from '@/lib/chart';
import {
  baseYieldInput,
  isBaseYield,
  stackCallout,
  trancheTip,
  yieldTip,
  type TrancheKey,
  type YieldInput,
  CS_DEFAULTS,
  CS_RANGES,
  CS_SCENARIOS,
  elGrid,
  lossSeries,
  makeStack,
  matchScenario,
  MEZZ_PREMIUM,
  NET_YIELD_YEARS,
  piePath,
  rulerTicks,
  scatterOrder,
  spreadLabels,
  stackBlocks,
  stackLosses,
  yieldModel,
  type Block,
  type BridgeStep,
  type ScenarioId,
  type Stack,
  type YieldModel,
} from '@/lib/labs/kapitalstruktur';
import '@/styles/labs/kapitalstruktur.css';
import { tLab } from '@/components/lab/labText';
import {
  ChartCallout,
  ChartFrame,
  HitRect,
  markProps,
  useChartCursor,
} from '@/components/lab/ChartTip';
import { SvgGhostKey } from '@/components/lab/GhostLegend';
import { pickCallout, type Box } from '@/lib/labs/chart-tip';

const t = translator(dict, 'de');

export interface CapitalStackLabProps {
  fullPage?: boolean;
  /** Accepted for the figure convention; this lab has no tabs. */
  tab?: string;
}

const pct0 = (v: number) => fmtPct(v, 0);
const pct1 = (v: number) => fmtPct(v, 1);
const pct2 = (v: number) => fmtPct(v, 2);
const dropText = (v: number) => fmtPct(-v, 0);
const monoW = (s: string, size = 11) => s.length * size * 0.62;

/* ======================================================================================
 * The stack
 * ==================================================================================== */

interface LabelDef {
  key: string;
  name: string;
  info: string[];
  loss: number;
  /** Block centre the leader line starts from. */
  y: number;
}

function StackChart(p: {
  stack: Stack;
  drop: number;
  unitranche: boolean;
  rm: boolean;
  yields: YieldModel;
}): JSX.Element {
  const wrap = useRef<HTMLDivElement>(null);
  const W = Math.max(290, Math.round(useElementWidth(wrap, 720)));
  const narrow = W < 560;
  const H = narrow ? 400 : 430;
  const drop = useTween(p.drop, 750, p.rm);
  const u = useTween(p.unitranche ? 1 : 0, 520, p.rm);

  const top = 40;
  const stackH = H - top - 18;
  const rx = 60; // ruler x
  const x0 = rx + 14;
  const colW = narrow ? clamp(W * 0.3, 92, 130) : clamp(W * 0.3, 150, 210);
  const lx = x0 + colW + 30; // label column
  const blocks = stackBlocks(p.stack, drop, top, stackH);
  const [eqB, mzB, snB] = blocks as [Block, Block, Block];
  const losses = stackLosses(p.stack, p.drop);
  const lineY = top + clamp(drop, 0, 1) * stackH;
  const gap = 1.5;
  const c = p.yields.coupons;

  // labels of both states (split and unitranche) – cross-faded with u
  const lineGap = 17;
  const info = (size: number, extra: string) =>
    narrow
      ? [t('cs.size', { size: pct0(size) }), extra]
      : [`${t('cs.size', { size: pct0(size) })} · ${extra}`];
  const split: LabelDef[] = [
    {
      key: 'equity',
      name: t('cs.t.equity'),
      info: info(p.stack.equity, t('cs.residual')),
      loss: losses.equity,
      y: eqB.y + eqB.h / 2,
    },
    {
      key: 'mezz',
      name: t('cs.t.mezz'),
      info: info(p.stack.mezz, t('cs.couponOf', { coupon: pct2(c.mezz) })),
      loss: losses.mezz,
      y: mzB.y + mzB.h / 2,
    },
    {
      key: 'senior',
      name: t('cs.t.senior'),
      info: info(p.stack.senior, t('cs.couponOf', { coupon: pct2(c.senior) })),
      loss: losses.senior,
      y: snB.y + snB.h / 2,
    },
  ].filter((l) => l.key === 'equity' || (l.key === 'mezz' ? p.stack.mezz > 0 : true));
  const merged: LabelDef[] = [
    split[0]!,
    {
      key: 'unitranche',
      name: t('cs.t.unitranche'),
      info: info(p.stack.senior + p.stack.mezz, t('cs.blendOf', { coupon: pct2(c.unitranche) })),
      loss: losses.unitranche,
      y: mzB.y + (mzB.h + snB.h) / 2,
    },
  ];
  const labelH = (l: LabelDef) => 16 + l.info.length * lineGap + 26;
  const place = (ls: LabelDef[]) => {
    const hs = ls.map(labelH);
    const minGap = Math.max(...hs) + 6;
    const ys = spreadLabels(
      ls.map((l, i) => l.y - hs[i]! / 2),
      minGap,
      top - 4,
      top + stackH - Math.max(...hs),
    );
    return ls.map((l, i) => ({ ...l, top: ys[i]! }));
  };
  const splitPlaced = place(split);
  const mergedPlaced = place(merged);

  const renderLabels = (ls: ReturnType<typeof place>, opacity: number) =>
    opacity > 0.01 ? (
      <g opacity={opacity}>
        {ls.map((l) => {
          const ty = l.top + 14;
          const lossText = l.loss > 1e-9 ? t('cs.loss', { loss: pct0(l.loss) }) : t('cs.noLoss');
          const pillW = monoW(lossText, 11) + 18;
          const pillY = ty + 4 + l.info.length * lineGap;
          return (
            <g key={l.key} class="cs-label">
              <path
                class="cs-leader"
                d={`M${x0 + colW + 4},${l.y.toFixed(1)}L${lx - 14},${(ty - 4).toFixed(1)}L${lx - 6},${(ty - 4).toFixed(1)}`}
              />
              <text class="cs-name" x={lx} y={ty}>
                {l.name}
              </text>
              {l.info.map((s, i) => (
                <text key={i} class="cs-info" x={lx} y={ty + (i + 1) * lineGap}>
                  {s}
                </text>
              ))}
              <g class={`cs-pill ${l.loss > 1e-9 ? 'is-loss' : 'is-safe'}`}>
                <rect x={lx} y={pillY} width={pillW} height={22} rx={11} />
                <text x={lx + pillW / 2} y={pillY + 15} text-anchor="middle">
                  {lossText}
                </text>
              </g>
            </g>
          );
        })}
      </g>
    ) : null;

  const ticks = rulerTicks(p.stack, p.unitranche);
  const label = p.unitranche
    ? t('cs.chartU', {
        eq: pct0(p.stack.equity),
        un: pct0(p.stack.senior + p.stack.mezz),
        drop: dropText(p.drop),
        lEq: pct0(losses.equity),
        lUn: pct0(losses.unitranche),
      })
    : t('cs.chart', {
        eq: pct0(p.stack.equity),
        mz: pct0(p.stack.mezz),
        sn: pct0(p.stack.senior),
        drop: dropText(p.drop),
        lEq: pct0(losses.equity),
        lMz: pct0(losses.mezz),
        lSn: pct0(losses.senior),
      });
  const newEv = t(narrow ? 'cs.newEvShort' : 'cs.newEv', { v: pct0(1 - p.drop) });
  const newEvW = monoW(newEv, 11.5) + 18;

  const fillRect = (b: Block, cls: string) =>
    b.h > gap * 2 ? (
      <rect class={cls} x={x0} y={b.y + gap} width={colW} height={b.h - gap * 2} rx={5} />
    ) : null;
  const lossRect = (b: Block) =>
    b.lossH > 0.5 && b.h > gap * 2 ? (
      <rect
        class="cs-loss"
        x={x0}
        y={b.y + gap}
        width={colW}
        height={Math.max(0, Math.min(b.lossH, b.h - gap) - gap)}
        rx={5}
      />
    ) : null;
  const uniBlock: Block = {
    key: 'senior',
    y: mzB.y,
    h: mzB.h + snB.h,
    size: p.stack.mezz + p.stack.senior,
    lossH: mzB.lossH + snB.lossH,
  };

  // marks for the tooltip: the tranches from the top
  const marks: { key: TrancheKey; b: Block }[] = p.unitranche
    ? [
        { key: 'equity', b: eqB },
        { key: 'unitranche', b: uniBlock },
      ]
    : ([
        { key: 'equity', b: eqB },
        { key: 'mezz', b: mzB },
        { key: 'senior', b: snB },
      ].filter((m) => m.b.h > 0.5) as { key: TrancheKey; b: Block }[]);
  const cur = useChartCursor(marks.length);
  const hovered = cur.index !== null ? marks[cur.index] : undefined;
  const tip = hovered ? trancheTip(p.stack, p.drop, hovered.key) : null;
  const anchor: Box | null = hovered
    ? { x: x0, y: hovered.b.y, w: colW, h: Math.max(4, hovered.b.h) }
    : null;
  const markOf = (key: TrancheKey) => {
    const i = marks.findIndex((m) => m.key === key);
    return i < 0 ? {} : markProps(cur, i);
  };

  // the decline line, always drawn (at the top while nothing is lost)
  const pillY = clamp(lineY + 6, top, top + stackH - 22);
  const co = stackCallout(p.stack, p.drop, p.unitranche);
  const coLayout = co
    ? pickCallout(
        x0 + colW - 14,
        top + co.boundary * stackH,
        co.text,
        [
          ['n', 14],
          ['s', 14],
          ['n', 4],
        ],
        { x0: 4, x1: x0 + colW - 2, y0: top + 2, y1: top + stackH - 2 },
        [
          { x: x0 + colW / 2 - newEvW / 2, y: pillY, w: newEvW, h: 22 },
          { x: rx, y: lineY - 2, w: colW + 20, h: 4 },
        ],
      )
    : null;

  return (
    <div class="cs-chart" ref={wrap}>
      <ChartFrame cursor={cur} label={t('cs.stackGroup')} vbW={W} vbH={H} tip={tip} anchor={anchor}>
        <svg class="cs-svg" data-ct-svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
          <defs>
            <pattern
              id="cs-loss-hatch"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" class="cs-hatch-bg" />
              <line x1="0" y1="0" x2="0" y2="7" class="cs-hatch-line" />
            </pattern>
            <linearGradient id="cs-uni-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="var(--dp-night-violet)" />
              <stop offset="1" stop-color="var(--dp-night-blue)" />
            </linearGradient>
          </defs>
          <text class="cs-head" x={rx} y={16} text-anchor="end">
            {t('cs.ruler')}
          </text>
          <text class="cs-head" x={x0} y={16}>
            {t('cs.ev')}
          </text>
          <line class="cs-ruler" x1={rx} x2={rx} y1={top} y2={top + stackH} />
          {drop > 0.001 && <line class="cs-ruler-loss" x1={rx} x2={rx} y1={top} y2={lineY} />}
          {ticks.map((v) => (
            <g key={v}>
              <line
                class="cs-ruler-tick"
                x1={rx - 5}
                x2={rx}
                y1={top + v * stackH}
                y2={top + v * stackH}
              />
              <text class="tick" x={rx - 9} y={top + v * stackH + 4} text-anchor="end">
                {dropText(v)}
              </text>
            </g>
          ))}

          <g {...markOf('equity')}>{fillRect(eqB, 'cs-block is-equity ct-target')}</g>
          <g opacity={1 - u}>
            <g {...markOf('mezz')}>{fillRect(mzB, 'cs-block is-mezz ct-target')}</g>
            <g {...markOf('senior')}>{fillRect(snB, 'cs-block is-senior ct-target')}</g>
          </g>
          {u > 0.01 && (
            <g opacity={u} {...markOf('unitranche')}>
              {fillRect(uniBlock, 'cs-block is-uni ct-target')}
            </g>
          )}
          {lossRect(eqB)}
          {p.unitranche ? lossRect(uniBlock) : [lossRect(mzB), lossRect(snB)]}

          <g class={`cs-line ${drop > 0.001 ? '' : 'is-rest'}`}>
            <line x1={rx} x2={x0 + colW + 6} y1={lineY} y2={lineY} />
            <g class="cs-newev">
              <rect x={x0 + colW / 2 - newEvW / 2} y={pillY} width={newEvW} height={22} rx={11} />
              <text x={x0 + colW / 2} y={pillY + 15} text-anchor="middle">
                {newEv}
              </text>
            </g>
          </g>
          {co && coLayout && <ChartCallout key="cushion" id={`cushion-${co.key}`} c={coLayout} />}

          {renderLabels(splitPlaced, 1 - u)}
          {renderLabels(mergedPlaced, u)}
          {marks.map((m, i) => (
            <HitRect key={m.key} i={i} x={x0} y={m.b.y} w={colW} h={m.b.h} />
          ))}
        </svg>
      </ChartFrame>
    </div>
  );
}

/* ======================================================================================
 * Yield: bridge and expected-loss grid
 * ==================================================================================== */

function BridgeChart(p: {
  model: YieldModel;
  input: YieldInput;
  unitranche: boolean;
  base: number;
  spread: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const W = Math.max(280, Math.round(useElementWidth(wrap, 640)));
  const narrow = W < 460;
  const steps = p.model.steps;
  const cur = useChartCursor(steps.length);
  const ghostModel = useMemo(
    () => (isBaseYield(p.input) ? null : yieldModel(baseYieldInput())),
    [isBaseYield(p.input)],
  );
  const rowH = 30;
  const head = ghostModel ? 22 : 8;
  const H = head + steps.length * rowH + 26;
  const labW = narrow ? 128 : 160;
  const valW = narrow ? 62 : 72;
  const maxV = Math.max(
    0.1,
    ...steps.map((s) => Math.max(s.from, s.to)),
    ...(ghostModel?.steps ?? []).map((s) => Math.max(s.from, s.to)),
  );
  const ticks = niceTicks(0, maxV, narrow ? 2 : 4);
  const topV = ticks[ticks.length - 1]! >= maxV - 1e-9 ? ticks[ticks.length - 1]! : maxV;
  const sx = scaleLinear([0, topV], [labW, W - valW]);
  // steps of 2.5 percent need a decimal, whole-percent steps none
  const tickDigits = ticks.every((v) => 1e-9 > Math.abs(v * 100 - Math.round(v * 100))) ? 0 : 1;
  const name = (s: BridgeStep) =>
    s.key === 'coupon' && p.unitranche ? t('cs.b.couponU') : t(`cs.b.${s.key}`);
  const val = (s: BridgeStep) =>
    s.kind === 'add'
      ? fmtPct(s.to - s.from, 2, true)
      : s.kind === 'sub'
        ? fmtPct(s.to - s.from, 2, true)
        : pct2(s.to);
  const label = t('cs.chart.bridge', {
    base: pct2(p.base),
    spread: pct2(p.spread),
    coupon: pct2(p.model.coupon),
    fee: pct2(p.model.feePa),
    el: pct2(p.model.el),
    net: pct2(p.model.net),
  });
  const idx = cur.index;
  const tip = idx !== null ? yieldTip(p.input, p.model, idx) : null;
  const rowY = (i: number) => head + i * rowH + 5;
  const anchor: Box | null =
    idx !== null
      ? (() => {
          const s = steps[idx]!;
          const x = sx(Math.min(s.from, s.to));
          return { x, y: rowY(idx), w: Math.max(4, Math.abs(sx(s.to) - sx(s.from))), h: 20 };
        })()
      : null;
  return (
    <div class="cs-bridge" ref={wrap}>
      <ChartFrame
        cursor={cur}
        label={t('cs.bridgeGroup')}
        vbW={W}
        vbH={H}
        tip={tip}
        anchor={anchor}
      >
        <svg class="cs-svg" data-ct-svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
          <defs>
            <pattern
              id="cs-el-hatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" class="cs-hatch-bg" />
              <line x1="0" y1="0" x2="0" y2="6" class="cs-hatch-line" />
            </pattern>
          </defs>
          {ticks.map((v) => (
            <g key={v}>
              <line
                class={v === 0 ? 'zero-line' : 'grid-line'}
                x1={sx(v)}
                x2={sx(v)}
                y1={head}
                y2={H - 22}
              />
              <text class="tick" x={sx(v)} y={H - 6} text-anchor="middle">
                {fmtPct(v, tickDigits)}
              </text>
            </g>
          ))}
          {ghostModel && <SvgGhostKey x={W} y={12} />}
          {ghostModel && (
            <g class="ghost-in" data-ghost="">
              {steps.map((s, i) => {
                const gs = ghostModel.steps.find((q) => q.key === s.key);
                if (!gs) return null;
                const gx = sx(Math.min(gs.from, gs.to));
                const gw = Math.abs(sx(gs.to) - sx(gs.from));
                return gw > 0.5 ? (
                  <rect
                    key={s.key}
                    class="ghost-bar"
                    x={gx}
                    y={rowY(i) - 2}
                    width={gw}
                    height={24}
                    rx={4}
                  />
                ) : null;
              })}
            </g>
          )}
          {steps.map((s, i) => {
            const y = rowY(i);
            const x = sx(Math.min(s.from, s.to));
            const w = Math.abs(sx(s.to) - sx(s.from));
            const next = steps[i + 1];
            const joins = next && next.kind !== 'total' && Math.abs(next.from - s.to) < 1e-12;
            return (
              <g key={s.key} class={`cs-step is-${s.kind} is-${s.key}`} {...markProps(cur, i)}>
                <text class="cs-step-name" x={0} y={y + 14}>
                  {name(s)}
                </text>
                <rect
                  class="cs-step-bar ct-target"
                  x={x}
                  y={y}
                  width={Math.max(w, 1)}
                  height={20}
                  rx={3}
                />
                <text class="cs-step-val" x={W} y={y + 14} text-anchor="end">
                  {val(s)}
                </text>
                {joins && (
                  <line class="cs-join" x1={sx(s.to)} x2={sx(s.to)} y1={y + 20} y2={y + rowH} />
                )}
              </g>
            );
          })}
          {steps.map((s, i) => (
            <HitRect key={s.key} i={i} x={0} y={rowY(i) - 4} w={W} h={rowH - 2} />
          ))}
        </svg>
      </ChartFrame>
    </div>
  );
}

const SCATTER = scatterOrder(200);

function LossGrid(p: { pd: number; lgd: number; el: number }) {
  const g = elGrid(p.pd, p.lgd);
  const cols = 20;
  const rows = Math.ceil(g.n / cols);
  const cell = 17;
  const W = cols * cell;
  const H = rows * cell;
  const defaulted = new Set(SCATTER.slice(0, g.defaults));
  const r = cell * 0.34;
  const label = t('cs.chart.grid', {
    n: fmtNumber(g.n),
    d: fmtNumber(g.defaults),
    lgd: pct0(g.lgd),
    lost: fmtNumber(g.lost, 'de', { digits: 1 }),
    el: pct2(p.el),
  });
  return (
    <figure class="cs-grid">
      <figcaption class="cs-grid-title">{t('cs.grid.title', { n: fmtNumber(g.n) })}</figcaption>
      <svg class="cs-grid-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {Array.from({ length: g.n }, (_, i) => {
          const cx = (i % cols) * cell + cell / 2;
          const cy = Math.floor(i / cols) * cell + cell / 2;
          if (!defaulted.has(i))
            return <circle key={i} class="cs-loan" cx={cx} cy={cy} r={r * 0.62} />;
          return (
            <g key={i}>
              <circle class="cs-loan is-def" cx={cx} cy={cy} r={r} />
              {g.lgd > 0 && <path class="cs-loan-lost" d={piePath(cx, cy, r, g.lgd)} />}
            </g>
          );
        })}
      </svg>
      <p class="cs-grid-text">
        {t('cs.grid.text', { d: fmtNumber(g.defaults), n: fmtNumber(g.n), lgd: pct0(g.lgd) })}
      </p>
      <ul class="cs-grid-legend" aria-label={t('cs.grid.legend')}>
        <li>
          <span class="cs-sw is-ok" aria-hidden="true" />
          {t('cs.grid.ok')}
        </li>
        <li>
          <span class="cs-sw is-def" aria-hidden="true" />
          {t('cs.grid.def')}
        </li>
      </ul>
    </figure>
  );
}

/* ======================================================================================
 * The lab
 * ==================================================================================== */

export default function CapitalStackLab(props: CapitalStackLabProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const [stack, setStack] = useState<Stack>(() => makeStack(CS_DEFAULTS.senior, CS_DEFAULTS.mezz));
  const [drop, setDrop] = useState<number>(CS_DEFAULTS.drop);
  const [base, setBase] = useState<number>(CS_DEFAULTS.base);
  const [spread, setSpread] = useState<number>(CS_DEFAULTS.spread);
  const [fee, setFee] = useState<number>(CS_DEFAULTS.fee);
  const [pd, setPd] = useState<number>(CS_DEFAULTS.pd);
  const [lgd, setLgd] = useState<number>(CS_DEFAULTS.lgd);
  const [unitranche, setUnitranche] = useState<boolean>(CS_DEFAULTS.unitranche);

  const snap = (v: number, r: { min: number; max: number; step: number }) =>
    Number((r.min + Math.round((clamp(v, r.min, r.max) - r.min) / r.step) * r.step).toFixed(6));

  const losses = stackLosses(stack, drop);
  const yieldInput: YieldInput = { base, spread, fee, pd, lgd, unitranche, stack };
  const yields = yieldModel(yieldInput);
  const sparks = useMemo(
    () => ({
      equity: lossSeries(stack, 'equity'),
      mezz: lossSeries(stack, 'mezz'),
      senior: lossSeries(stack, 'senior'),
      unitranche: lossSeries(stack, 'unitranche'),
    }),
    [stack],
  );

  const scenarios = (
    <Choice<ScenarioId>
      label={t('cs.scenarios')}
      value={matchScenario(drop)}
      onChange={(id) => setDrop(CS_SCENARIOS.find((s) => s.id === id)!.drop)}
      custom
      onReset={() => {
        setDrop(CS_DEFAULTS.drop);
        setStack(makeStack(CS_DEFAULTS.senior, CS_DEFAULTS.mezz));
        setUnitranche(CS_DEFAULTS.unitranche);
      }}
      items={CS_SCENARIOS.map((s) => ({
        id: s.id,
        label: s.id === 'basis' ? t('cs.sc.basis') : t(`cs.sc.${s.id}`, { drop: dropText(s.drop) }),
      }))}
    />
  );

  const controls = (
    <>
      <LabSlider
        id="cs-drop"
        label={t('cs.drop')}
        value={drop}
        {...CS_RANGES.drop}
        valueText={dropText(drop)}
        onInput={(v) => setDrop(snap(v, CS_RANGES.drop))}
        base={CS_DEFAULTS.drop}
        baseText={dropText(CS_DEFAULTS.drop)}
        marks={[
          { value: stack.equity, label: tLab('lab.mark.equityGone') },
          ...(unitranche
            ? []
            : [{ value: losses.seniorCushion, label: tLab('lab.mark.seniorHit') }]),
        ]}
      />
      <LabSlider
        id="cs-senior"
        label={t('cs.senior')}
        value={stack.senior}
        {...CS_RANGES.senior}
        valueText={pct0(stack.senior)}
        base={CS_DEFAULTS.senior}
        baseText={pct0(CS_DEFAULTS.senior)}
        onInput={(v) => setStack((s) => makeStack(snap(v, CS_RANGES.senior), s.mezz, 'senior'))}
      />
      <LabSlider
        id="cs-mezz"
        label={t('cs.mezz')}
        value={stack.mezz}
        {...CS_RANGES.mezz}
        valueText={pct0(stack.mezz)}
        base={CS_DEFAULTS.mezz}
        baseText={pct0(CS_DEFAULTS.mezz)}
        hint={t('cs.equityHint', { equity: pct0(stack.equity) })}
        onInput={(v) => setStack((s) => makeStack(s.senior, snap(v, CS_RANGES.mezz), 'mezz'))}
      />
      <button
        type="button"
        class="cs-toggle"
        aria-pressed={unitranche}
        onClick={() => setUnitranche((x) => !x)}
      >
        <span class="cs-toggle-track" aria-hidden="true">
          <span class="cs-toggle-knob" />
        </span>
        <span class="cs-toggle-text">
          <span class="cs-toggle-label">{t('cs.unitranche')}</span>
          <span class="cs-toggle-hint">{t('cs.unitrancheHint')}</span>
        </span>
      </button>
    </>
  );

  const lossKpi = (id: 'equity' | 'mezz' | 'senior' | 'unitranche', from: number): KpiDef => ({
    id: `loss-${id}`,
    label: t(`cs.kpi.${id}`),
    value: losses[id],
    format: pct0,
    sub: from <= 1e-9 ? t('cs.kpi.lossFirst') : t('cs.kpi.lossFrom', { from: pct0(from) }),
    tone: losses[id] > 1e-9 ? 'bad' : 'good',
    spark: sparks[id],
  });
  const couponKpi: KpiDef = unitranche
    ? {
        id: 'blend',
        label: t('cs.kpi.blend'),
        value: yields.coupon,
        format: pct2,
        sub: t('cs.kpi.blendSub', { s: pct2(yields.coupons.senior), m: pct2(yields.coupons.mezz) }),
      }
    : {
        id: 'coupon',
        label: t('cs.kpi.coupon'),
        value: yields.coupon,
        format: pct2,
        sub: t('cs.kpi.couponSub', { base: pct2(base), spread: pct2(spread) }),
      };
  const y0 = yieldModel({ ...CS_DEFAULTS, unitranche, stack });
  const elKpi: KpiDef = {
    id: 'el',
    label: t('cs.kpi.el'),
    value: yields.el,
    format: pct2,
    base: y0.el,
    delta: (d) => fmtPp(d, 2),
    better: 'down',
    sub: t('cs.kpi.elSub', { pd: pct1(pd), lgd: pct0(lgd) }),
    tone: 'gp',
  };
  const kpis: KpiDef[] = unitranche
    ? [lossKpi('equity', 0), lossKpi('unitranche', stack.equity), couponKpi, elKpi]
    : [
        lossKpi('equity', 0),
        lossKpi('mezz', stack.equity),
        lossKpi('senior', losses.seniorCushion),
        couponKpi,
        elKpi,
      ];

  const extra = (
    <div class="cs-yield" role="group" aria-labelledby="cs-yield-title">
      <div class="cs-yield-head">
        <p class="cs-yield-title" id="cs-yield-title">
          {t('cs.yield.title')}
        </p>
        <p class="cs-yield-lead">{t('cs.yield.lead')}</p>
      </div>
      <div class="cs-yield-controls" role="group" aria-label={t('cs.yield.controls')}>
        <LabSlider
          id="cs-base"
          label={t('cs.base')}
          value={base}
          {...CS_RANGES.base}
          valueText={pct2(base)}
          onInput={(v) => setBase(snap(v, CS_RANGES.base))}
          base={CS_DEFAULTS.base}
          baseText={pct2(CS_DEFAULTS.base)}
        />
        <LabSlider
          id="cs-spread"
          label={t('cs.spread')}
          value={spread}
          {...CS_RANGES.spread}
          valueText={pct2(spread)}
          base={CS_DEFAULTS.spread}
          baseText={pct2(CS_DEFAULTS.spread)}
          hint={t('cs.premiumNote', { premium: fmtPp(MEZZ_PREMIUM, 0, false) })}
          onInput={(v) => setSpread(snap(v, CS_RANGES.spread))}
        />
        <LabSlider
          id="cs-fee"
          label={t('cs.fee')}
          value={fee}
          {...CS_RANGES.fee}
          valueText={pct2(fee)}
          base={CS_DEFAULTS.fee}
          baseText={pct2(CS_DEFAULTS.fee)}
          hint={t('cs.feeHint', { years: fmtYears(NET_YIELD_YEARS) })}
          onInput={(v) => setFee(snap(v, CS_RANGES.fee))}
        />
        <LabSlider
          id="cs-pd"
          label={t('cs.pd')}
          value={pd}
          {...CS_RANGES.pd}
          valueText={pct1(pd)}
          base={CS_DEFAULTS.pd}
          baseText={pct1(CS_DEFAULTS.pd)}
          onInput={(v) => setPd(snap(v, CS_RANGES.pd))}
        />
        <LabSlider
          id="cs-lgd"
          label={t('cs.lgd')}
          value={lgd}
          {...CS_RANGES.lgd}
          valueText={pct0(lgd)}
          base={CS_DEFAULTS.lgd}
          baseText={pct0(CS_DEFAULTS.lgd)}
          onInput={(v) => setLgd(snap(v, CS_RANGES.lgd))}
        />
      </div>
      <div class="cs-yield-charts">
        <BridgeChart
          model={yields}
          input={yieldInput}
          unitranche={unitranche}
          base={base}
          spread={spread}
        />
        <LossGrid pd={pd} lgd={lgd} el={yields.el} />
      </div>
    </div>
  );

  const wys = (
    <>
      <p>
        {drop <= 1e-9
          ? t('cs.wys.none')
          : [
              t('cs.wys.drop', { drop: pct0(drop), eq: pct0(losses.equity) }),
              unitranche
                ? t('cs.wys.uni', {
                    un: pct0(losses.unitranche),
                    blend: pct2(yields.coupons.unitranche),
                    sc: pct2(yields.coupons.senior),
                    mc: pct2(yields.coupons.mezz),
                  })
                : [
                    losses.mezz > 1e-9
                      ? t('cs.wys.mezz', { mz: pct0(losses.mezz) })
                      : stack.mezz > 0
                        ? t('cs.wys.mezzSafe')
                        : '',
                    losses.senior > 1e-9
                      ? t('cs.wys.seniorHit', { sn: pct0(losses.senior) })
                      : t('cs.wys.seniorSafe', { cushion: pct0(losses.seniorCushion) }),
                  ]
                    .filter(Boolean)
                    .join(' '),
            ].join(' ')}
      </p>
      <p>
        {t('cs.wys.yield', {
          coupon: pct2(yields.coupon),
          fee: pct2(yields.feePa),
          el: pct2(yields.el),
          net: pct2(yields.net),
        })}
      </p>
    </>
  );

  const dropRows = Array.from({ length: 10 }, (_, i) => i / 10);
  if (!dropRows.some((d) => 1e-9 > Math.abs(d - drop))) {
    dropRows.push(drop);
    dropRows.sort((a, b) => a - b);
  }
  const cols: { key: 'equity' | 'mezz' | 'senior' | 'unitranche'; name: string; size: number }[] =
    unitranche
      ? [
          { key: 'equity', name: t('cs.t.equity'), size: stack.equity },
          { key: 'unitranche', name: t('cs.t.unitranche'), size: stack.senior + stack.mezz },
        ]
      : [
          { key: 'equity', name: t('cs.t.equity'), size: stack.equity },
          { key: 'mezz', name: t('cs.t.mezz'), size: stack.mezz },
          { key: 'senior', name: t('cs.t.senior'), size: stack.senior },
        ];
  const table = (
    <>
      <table class="data-table">
        <caption>{t('cs.table.loss')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('cs.col.drop')}</th>
            {cols.map((c) => (
              <th key={c.key} scope="col">
                {t('cs.col.tranche', { name: c.name, size: pct0(c.size) })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dropRows.map((d) => {
            const l = stackLosses(stack, d);
            return (
              <tr key={d} class={Math.abs(d - drop) < 1e-9 ? 'is-sel' : undefined}>
                <th scope="row">{dropText(d)}</th>
                {cols.map((c) => (
                  <td key={c.key}>{pct0(l[c.key])}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <table class="data-table">
        <caption>{t('cs.table.yield')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('cs.col.item')}</th>
            <th scope="col">{t('cs.col.value')}</th>
          </tr>
        </thead>
        <tbody>
          {yields.steps.map((s) => (
            <tr key={s.key}>
              <th scope="row">
                {s.key === 'coupon' && unitranche ? t('cs.b.couponU') : t(`cs.b.${s.key}`)}
              </th>
              <td>
                {s.kind === 'total' || s.kind === 'base'
                  ? pct2(s.to)
                  : fmtPct(s.to - s.from, 2, true)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );

  return (
    <LabShell
      id="kapitalstruktur"
      family="strategien"
      title={t('cs.title')}
      eyebrow={t('cs.eyebrow')}
      scenarios={scenarios}
      controls={controls}
      chart={
        <StackChart stack={stack} drop={drop} unitranche={unitranche} rm={rm} yields={yields} />
      }
      kpis={<KpiRow key={unitranche ? 'u' : 's'} items={kpis} label={t('cs.kpis')} />}
      extra={extra}
      whatYouSee={wys}
      table={table}
      fullPage={props.fullPage}
    />
  );
}
