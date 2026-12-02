/**
 * Lab «pacing» (docs/MASTER_PROMPT.md §8.8): Pacing-Planer on the dark stage.
 *
 * One chart in two panels on a shared time axis: above, the NAV of the programme as stacked
 * areas by vintage (year 1 at the bottom), the target share as an amount and the open
 * commitments (dashed); below, a strip with the private markets share against the target, the
 * part above the target shaded. The switch «Börsenkorrektur» shows the denominator effect: the
 * share jumps in the year of the correction although nothing was bought (ghost line = without
 * the correction). Numbers from pacingPlan, vintageNavs and solveCommitment via
 * src/lib/labs/pacing.ts. Sliders follow without delay; scenario changes morph (useTween, D-42).
 */
import type { JSX } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { tLab } from '@/components/lab/labText';
import { useMemo } from 'preact/hooks';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { pacing as dict } from '@/i18n/dict/pacing';
import { translator } from '@/i18n/types';
import { areaPath, linePath, niceStep, niceTicks, scaleLinear, type Point } from '@/lib/chart';
import { fmtMio, fmtMoneyAuto, fmtNumber, fmtPct, fmtPp, fmtYear } from '@/lib/format';
import {
  PACING_HORIZON,
  PACING_INITIAL,
  PACING_RANGES,
  PACING_SCENARIOS,
  PACING_SCENARIO_IDS,
  SHOCK_DROP,
  commitOf,
  matchPacingScenario,
  mioValue,
  pacingTip,
  pacingSummary,
  pacingText,
  planOf,
  shockInfo,
  solveRate,
  targetStatus,
  vintageStacks,
  type PacingLabState,
  type PacingScenarioId,
} from '@/lib/labs/pacing';
import { segmentsAbove, spreadLabels } from '@/lib/labs/spread-labels';
import type { PacingYear } from '@/lib/pm';
import { ChartFrame, HitRect, useChartCursor } from '@/components/lab/ChartTip';
import type { Box } from '@/lib/labs/chart-tip';

const t = translator(dict, 'de');
const SPRING_MS = 680;
const N = PACING_HORIZON;

/** Mio. tick label with as many decimals as the tick step needs. */
function mioTick(v: number, step: number): string {
  const digits = step >= 1e6 ? 0 : step >= 1e5 ? 1 : 2;
  return fmtNumber(v / 1e6, 'de', { digits });
}

interface ChartProps {
  s: PacingLabState;
  plan: PacingYear[];
  ghost: PacingYear[];
  /** NAV per year of the base case (same portfolio), or null at base: drawn as a ghost line. */
  baseNav: number[] | null;
  width: number;
}

function PacingChart({ s, plan, ghost, baseNav, width }: ChartProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const cur = useChartCursor(N);
  const hover = cur.index !== null ? cur.index + 1 : null;
  const stacks = vintageStacks(s);
  const unfunded = plan.map((y) => y.unfunded);
  const targetAmt = [s.portfolio, ...plan.map((y) => y.total)].map((v) => v * s.target);
  const share = [0, ...plan.map((y) => y.share)];
  const ghostShare = [0, ...ghost.map((y) => y.share)];
  const target = [...stacks.flat(), ...unfunded, ...targetAmt, ...share, ...ghostShare, s.target];
  const tw = useTween(target, SPRING_MS, rm);
  let o = 0;
  const take = (n: number) => {
    const out = tw.slice(o, o + n);
    o += n;
    return out;
  };
  const twStacks = stacks.map((row) => take(row.length));
  const twUnf = take(N);
  const twTarget = take(N + 1);
  const twShare = take(N + 1);
  const twGhost = take(N + 1);
  const twTargetShare = take(1)[0] ?? s.target;

  const sum = pacingSummary(s, plan);
  const sh = shockInfo(s);

  const W = Math.max(280, Math.round(width));
  const narrow = W < 560;
  const left = narrow ? 36 : 46;
  const right = W - (narrow ? 8 : 86);
  const top1 = 24;
  const base1 = top1 + (narrow ? 176 : 236);
  const top2 = base1 + 44;
  const base2 = top2 + (narrow ? 108 : 140);
  const H = base2 + 28;
  const years = Array.from({ length: N + 1 }, (_, i) => i);
  const x = scaleLinear([0, N], [left, right]);

  // top panel: amounts
  const navTop = twStacks[twStacks.length - 1] ?? years.map(() => 0);
  const maxAmt = Math.max(1, ...navTop, ...twTarget, ...twUnf, ...(baseNav ?? []));
  const step1 = niceStep(maxAmt * 1.05, 4);
  const yMax1 = Math.ceil((maxAmt * 1.05) / step1) * step1;
  const ticks1 = niceTicks(0, yMax1, 4);
  const y1 = scaleLinear([0, yMax1], [base1, top1]);
  const ptsOf = (vals: number[], from = 0): Point[] => vals.map((v, i) => [x(i + from), y1(v)]);

  // bottom strip: share
  const maxShare = Math.max(0.05, ...twShare, ...twGhost, twTargetShare);
  const step2 = niceStep(maxShare * 1.1, 3);
  const yMax2 = Math.ceil((maxShare * 1.1) / step2) * step2;
  const ticks2 = niceTicks(0, yMax2, 3);
  const y2 = scaleLinear([0, yMax2], [base2, top2]);
  const sharePts: Point[] = twShare.map((v, i) => [x(i), y2(v)]);
  const ghostPts: Point[] = twGhost.map((v, i) => [x(i), y2(v)]);
  const over = segmentsAbove(years, twShare, twTargetShare).map((poly) =>
    poly.map(([xx, yy]) => [x(xx), y2(yy)] as Point),
  );
  const targetY2 = y2(twTargetShare);

  // shock band and jump annotation
  const shockYear = sh?.year ?? null;
  const bandX0 = shockYear !== null ? x(shockYear - 1) : 0;
  const bandX1 = shockYear !== null ? x(shockYear) : 0;
  const jumpTop = shockYear !== null ? y2(twShare[shockYear] ?? 0) : 0;
  const jumpBottom = shockYear !== null ? y2(twGhost[shockYear] ?? 0) : 0;
  const jumpLabelLeft = shockYear !== null && x(shockYear) > right - 120;

  // peak marker (hidden when it would sit on the jump label)
  const peakX = x(sum.peakYear);
  const peakY = y2(twShare[sum.peakYear] ?? sum.peakShare);
  const showPeakLabel = shockYear === null || Math.abs(sum.peakYear - shockYear) > 2;

  // end labels on wide screens
  const endNav = navTop[N] ?? 0;
  const endTarget = twTarget[N] ?? 0;
  const endUnf = twUnf[N - 1] ?? 0;
  const [eyNav, eyTarget, eyUnf] = spreadLabels(
    [y1(endNav) + 4, y1(endTarget) + 4, y1(endUnf) + 4],
    14,
    top1 + 4,
    base1 + 4,
  );

  const xLabelEvery = narrow ? 2 : 1;
  const status = targetStatus(sum.peakShare, s.target);

  let aria = t('pc.aria', {
    commit: fmtMoneyAuto(sum.commit),
    n: N,
    nav: fmtMoneyAuto(sum.peakNav),
    peak: fmtPct(sum.peakShare, 1),
    year: fmtYear(sum.peakYear),
    target: fmtPct(s.target, 1),
    lastYear: fmtYear(sum.lastYear),
    last: fmtPct(sum.lastShare, 1),
    unfunded: fmtMoneyAuto(sum.peakUnfunded),
  });
  if (sh) {
    aria += ` ${t('pc.ariaShock', {
      drop: fmtPct(-SHOCK_DROP, 0),
      year: fmtYear(sh.year),
      jump: fmtPp(sh.jump, 1),
      share: fmtPct(sh.shareWith, 1),
    })}`;
  }

  // year read-out: pointer, tap or arrow keys (chart kit); the table has the same values
  let tip: JSX.Element | null = null;
  const hy = hover !== null ? plan[hover - 1] : undefined;
  if (hover !== null && hy) {
    const hx = x(hover);
    tip = (
      <g class="pc-tip" aria-hidden="true">
        <line class="pc-tip-line" x1={hx} x2={hx} y1={top1} y2={base2} />
        <circle class="pc-tip-dot" cx={hx} cy={y1(hy.nav)} r="4" />
        <circle class="pc-tip-dot" cx={hx} cy={y2(hy.share)} r="4" />
      </g>
    );
  }
  const colW = x(1) - x(0);
  const tipData = hover !== null && hy ? pacingTip(s, plan, hover) : null;
  const anchor: Box | null =
    hover !== null ? { x: x(hover) - colW / 2, y: top1, w: colW, h: base2 - top1 } : null;
  const basePts: Point[] | null = baseNav ? baseNav.map((v, i) => [x(i), y1(v)]) : null;

  return (
    <ChartFrame
      cursor={cur}
      label={t('pc.chartGroup')}
      vbW={W}
      vbH={H}
      tip={tipData}
      anchor={anchor}
    >
      <svg
        class="pc-svg"
        data-ct-svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label={aria}
      >
        {/* year grid */}
        {years.map((k) => (
          <line key={`vg${k}`} class="pc-vgrid" x1={x(k)} x2={x(k)} y1={top1} y2={base2} />
        ))}

        {shockYear !== null && (
          <g class="pc-shock">
            <rect
              x={bandX0}
              y={top1 - 18}
              width={bandX1 - bandX0}
              height={base2 - top1 + 18}
              rx="6"
            />
            <text
              class="pc-shock-label pc-halo"
              x={(bandX0 + bandX1) / 2}
              y={top1 - 6}
              text-anchor={bandX1 > right - 30 ? 'end' : bandX0 < left + 30 ? 'start' : 'middle'}
            >
              {t('pc.shockLabel', { drop: fmtPct(-SHOCK_DROP, 0) })}
            </text>
          </g>
        )}

        {/* top panel */}
        {ticks1.map((v) => (
          <g key={`t1${v}`}>
            <line
              class={v === 0 ? 'zero-line' : 'grid-line'}
              x1={left}
              x2={right}
              y1={y1(v)}
              y2={y1(v)}
            />
            <text class="tick" x={left - 6} y={y1(v) + 4} text-anchor="end">
              {mioTick(v, step1)}
            </text>
          </g>
        ))}
        {twStacks.map((row, v) => {
          const lower = v === 0 ? years.map(() => 0) : twStacks[v - 1]!;
          return (
            <path
              key={`v${v}`}
              class="pc-vintage"
              style={{ fillOpacity: Math.max(0.22, 0.82 - v * 0.05) }}
              d={areaPath(ptsOf(row), ptsOf(lower))}
            />
          );
        })}
        {basePts && <path class="ghost-line ghost-in" data-ghost="" d={linePath(basePts)} />}
        <path class="pc-nav-line" d={linePath(ptsOf(navTop))} />
        <path class="pc-target-amt" d={linePath(ptsOf(twTarget))} />
        <path class="pc-unfunded" d={linePath(ptsOf(twUnf, 1))} />
        {!narrow && (
          <g>
            <text class="pc-end is-nav pc-halo" x={right + 8} y={eyNav}>
              {t('pc.end.nav')} {mioTick(endNav, 1e5)}
            </text>
            <text class="pc-end is-target pc-halo" x={right + 8} y={eyTarget}>
              {t('pc.end.target')} {mioTick(endTarget, 1e5)}
            </text>
            <text class="pc-end is-unf pc-halo" x={right + 8} y={eyUnf}>
              {t('pc.end.unfunded')} {mioTick(endUnf, 1e5)}
            </text>
          </g>
        )}

        {/* bottom strip */}
        <text class="pc-strip-title" x={0} y={top2 - 14}>
          {t('pc.stripTitle')}
        </text>
        {ticks2.map((v) => (
          <g key={`t2${v}`}>
            <line
              class={v === 0 ? 'zero-line' : 'grid-line'}
              x1={left}
              x2={right}
              y1={y2(v)}
              y2={y2(v)}
            />
            <text class="tick" x={left - 6} y={y2(v) + 4} text-anchor="end">
              {fmtPct(v, 0)}
            </text>
          </g>
        ))}
        {over.map((poly, i) => (
          <path key={`o${i}`} class="pc-over" d={`${linePath(poly)}Z`} />
        ))}
        <line class="pc-target-line" x1={left} x2={right} y1={targetY2} y2={targetY2} />
        <text
          class="pc-target-label pc-halo"
          x={narrow ? left + 4 : right + 8}
          y={narrow ? targetY2 - 5 : targetY2 + 4}
        >
          {t('pc.targetLabel', { target: fmtPct(s.target, 1) })}
        </text>
        {sh && <path class="pc-ghost" d={linePath(ghostPts)} />}
        <path class="pc-share" d={linePath(sharePts)} />
        {sharePts.map(([px, py], i) =>
          i === 0 ? null : <circle key={`d${i}`} class="pc-dot" cx={px} cy={py} r="2.6" />,
        )}
        <circle class={`pc-peak is-${status}`} cx={peakX} cy={peakY} r="5.5" />
        {showPeakLabel && (
          <text
            class="pc-peak-label pc-halo"
            x={peakX}
            y={Math.max(top2 - 2, peakY - 10)}
            text-anchor={peakX > right - 50 ? 'end' : peakX < left + 50 ? 'start' : 'middle'}
          >
            {t('pc.peakLabel', { peak: fmtPct(sum.peakShare, 1) })}
          </text>
        )}
        {sh && shockYear !== null && Math.abs(jumpBottom - jumpTop) > 1 && (
          <g class="pc-jump">
            <line x1={x(shockYear)} x2={x(shockYear)} y1={jumpBottom} y2={jumpTop + 4} />
            <path
              d={`M${x(shockYear) - 4},${jumpTop + 7}L${x(shockYear)},${jumpTop + 1}L${x(shockYear) + 4},${jumpTop + 7}`}
            />
            <text
              class="pc-jump-label pc-halo"
              x={jumpLabelLeft ? x(shockYear) - 9 : x(shockYear) + 9}
              y={Math.min(base2 - 4, Math.max(jumpTop, jumpBottom) + 16)}
              text-anchor={jumpLabelLeft ? 'end' : 'start'}
            >
              {t('pc.jumpLabel', { jump: fmtPp(sh.jump, 1) })}
            </text>
          </g>
        )}
        <line class="zero-line" x1={left} x2={right} y1={base2} y2={base2} />
        {years.map((k) =>
          k % xLabelEvery === 0 ? (
            <text key={`x${k}`} class="tick" x={x(k)} y={base2 + 18} text-anchor="middle">
              {fmtYear(k, true)}
            </text>
          ) : null,
        )}
        {tip}
        {years.slice(1).map((k) => (
          <HitRect
            key={`h${k}`}
            i={k - 1}
            x={x(k) - colW / 2}
            y={top1 - 18}
            w={colW}
            h={base2 - top1 + 18}
          />
        ))}
      </svg>
    </ChartFrame>
  );
}

function PacingLegend({ shock, base }: { shock: boolean; base: boolean }): JSX.Element {
  return (
    <ul class="pc-legend" aria-label={t('pc.legend')}>
      <li>
        <span class="pc-sw pc-sw-vint" aria-hidden="true" />
        {t('pc.lg.vintages')}
      </li>
      <li>
        <span class="pc-sw pc-sw-target" aria-hidden="true" />
        {t('pc.lg.target')}
      </li>
      <li>
        <span class="pc-sw pc-sw-unf" aria-hidden="true" />
        {t('pc.lg.unfunded')}
      </li>
      <li>
        <span class="pc-sw pc-sw-share" aria-hidden="true" />
        {t('pc.lg.share')}
      </li>
      <li>
        <span class="pc-sw pc-sw-over" aria-hidden="true" />
        {t('pc.lg.over')}
      </li>
      {shock && (
        <li>
          <span class="pc-sw pc-sw-ghost" aria-hidden="true" />
          {t('pc.lg.ghost')}
        </li>
      )}
      {base && (
        <li>
          <span class="pc-sw pc-sw-base" aria-hidden="true" />
          {t('pc.lg.base')}
        </li>
      )}
    </ul>
  );
}

function PacingTable({ s, plan }: { s: PacingLabState; plan: PacingYear[] }): JSX.Element {
  const m = (v: number) => fmtMoneyAuto(v);
  return (
    <table class="data-table">
      <caption class="sr-only">{t('pc.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('pc.th.year')}</th>
          <th scope="col">{t('pc.th.calls')}</th>
          <th scope="col">{t('pc.th.dists')}</th>
          <th scope="col">{t('pc.th.nav')}</th>
          <th scope="col">{t('pc.th.unfunded')}</th>
          <th scope="col">{t('pc.th.other')}</th>
          <th scope="col">{t('pc.th.total')}</th>
          <th scope="col">{t('pc.th.share')}</th>
          <th scope="col">{t('pc.th.targetAmt')}</th>
        </tr>
      </thead>
      <tbody>
        {plan.map((y) => {
          const isShock = s.shock && y.year === s.shockYear;
          return (
            <tr key={y.year} class={isShock ? 'is-shock' : undefined}>
              <th scope="row">
                {fmtYear(y.year)}
                {isShock && <span class="pc-shock-tag"> · {t('pc.shockRow')}</span>}
              </th>
              <td>{m(y.calls)}</td>
              <td>{m(y.dists)}</td>
              <td>{m(y.nav)}</td>
              <td>{m(y.unfunded)}</td>
              <td>{m(y.other)}</td>
              <td>{m(y.total)}</td>
              <td>{fmtPct(y.share, 2)}</td>
              <td>{m(y.total * s.target)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export interface PacingLabProps {
  fullPage?: boolean;
  /** Unused (one view); kept for the figure convention. */
  tab?: string;
}

interface SolveResult {
  target: number;
  growth: number;
  rate: number | null;
}

export default function PacingLab(props: PacingLabProps): JSX.Element {
  const uid = `pc-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const [s, setS] = useState<PacingLabState>({ ...PACING_INITIAL });
  const [solved, setSolved] = useState<SolveResult | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(chartRef, 640);

  const plan = planOf(s);
  const ghost = planOf(s, false);
  // base case with the same portfolio size: its NAV is the dashed silhouette in the top panel
  const atBase = matchPacingScenario(s) === 'basis';
  const baseNav = atBase
    ? null
    : [0, ...planOf({ ...PACING_SCENARIOS.basis, portfolio: s.portfolio }).map((y) => y.nav)];
  const sum = pacingSummary(s, plan);
  const status = targetStatus(sum.peakShare, s.target);
  const scenario = matchPacingScenario(s);
  const B = PACING_INITIAL;
  const sum0 = useMemo(() => pacingSummary(B, planOf(B)), [B]);
  const targetRate = useMemo(() => solveRate(s), [s.target, s.portfolio, s.growth]);
  const set = (patch: Partial<PacingLabState>) => setS((prev) => ({ ...prev, ...patch }));

  const solve = () => {
    const rate = solveRate(s);
    setSolved({ target: s.target, growth: s.growth, rate });
    if (rate !== null) set({ commitRate: rate });
  };
  const solveMsg =
    solved &&
    Math.abs(solved.target - s.target) < 1e-12 &&
    Math.abs(solved.growth - s.growth) < 1e-12
      ? solved.rate === null
        ? t('pc.unreachable', { target: fmtPct(s.target, 1) })
        : Math.abs(solved.rate - s.commitRate) < 1e-12
          ? t('pc.solved', { target: fmtPct(s.target, 1) })
          : ''
      : '';

  const sc = (id: PacingScenarioId) => {
    const c = PACING_SCENARIOS[id];
    return {
      id,
      label: t(`pc.sc.${id}`),
      title: t(`pc.sc.${id}.title`, {
        commit: fmtMoneyAuto(c.commitRate * s.portfolio),
        target: fmtPct(c.target, 1),
        drop: fmtPct(-SHOCK_DROP, 0),
        year: fmtYear(c.shockYear),
      }),
    };
  };

  const kpis: KpiDef[] = [
    {
      id: 'peak',
      label: t('pc.kpi.peak'),
      value: sum.peakShare,
      format: (v) => fmtPct(v, 1),
      sub: t('pc.kpi.peakSub', { year: fmtYear(sum.peakYear), target: fmtPct(s.target, 1) }),
      tone: status === 'over' ? 'bad' : status === 'on' ? 'good' : 'default',
      base: sum0.peakShare,
      delta: (d) => fmtPp(d, 1),
    },
    {
      id: 'last',
      label: t('pc.kpi.last', { year: fmtYear(sum.lastYear) }),
      value: sum.lastShare,
      format: (v) => fmtPct(v, 1),
      sub: t('pc.kpi.lastSub', { nav: fmtMoneyAuto(plan[plan.length - 1]!.nav) }),
      base: sum0.lastShare,
      delta: (d) => fmtPp(d, 1),
    },
    {
      id: 'commit',
      label: t('pc.kpi.commit'),
      value: sum.commit,
      format: mioValue,
      sub: t('pc.kpi.commitSub', { rate: fmtPct(s.commitRate, 1) }),
      tone: 'gp',
    },
    {
      id: 'unfunded',
      label: t('pc.kpi.unfunded'),
      value: sum.peakUnfunded,
      format: mioValue,
      sub: t('pc.kpi.unfundedSub', { year: fmtYear(sum.peakUnfundedYear) }),
    },
  ];

  return (
    <LabShell
      id="pacing"
      family="praxis"
      title={t('pc.title')}
      fullPage={props.fullPage}
      eyebrow={t('pc.eyebrow', { n: N })}
      scenarios={
        <Choice<PacingScenarioId>
          label={t('pc.scenarios')}
          value={scenario}
          onChange={(id) => {
            setSolved(null);
            setS((prev) => ({ ...prev, ...PACING_SCENARIOS[id] }));
          }}
          custom
          onReset={() => {
            setSolved(null);
            setS({ ...PACING_INITIAL });
          }}
          items={PACING_SCENARIO_IDS.map(sc)}
          size="sm"
        />
      }
      controls={
        <>
          <LabSlider
            id={`${uid}-pf`}
            label={t('pc.portfolio')}
            value={s.portfolio}
            {...PACING_RANGES.portfolio}
            valueText={fmtMio(s.portfolio, 'USD', 0)}
            base={B.portfolio}
            baseText={fmtMio(B.portfolio, 'USD', 0)}
            onInput={(portfolio) => set({ portfolio })}
          />
          <LabSlider
            id={`${uid}-target`}
            label={t('pc.target')}
            value={s.target}
            {...PACING_RANGES.target}
            valueText={fmtPct(s.target, 1)}
            base={B.target}
            baseText={fmtPct(B.target, 1)}
            onInput={(target) => set({ target })}
          />
          <LabSlider
            id={`${uid}-growth`}
            label={t('pc.growth')}
            value={s.growth}
            {...PACING_RANGES.growth}
            valueText={fmtPct(s.growth, 1)}
            base={B.growth}
            baseText={fmtPct(B.growth, 1)}
            onInput={(growth) => set({ growth })}
          />
          <LabSlider
            id={`${uid}-commit`}
            label={t('pc.commit')}
            value={s.commitRate}
            {...PACING_RANGES.commitRate}
            valueText={fmtMoneyAuto(commitOf(s))}
            hint={t('pc.commitHint', { rate: fmtPct(s.commitRate, 1) })}
            base={B.commitRate}
            baseText={fmtMoneyAuto(commitOf(B))}
            marks={
              targetRate === null ? [] : [{ value: targetRate, label: tLab('lab.mark.target') }]
            }
            onInput={(commitRate) => set({ commitRate })}
          />
          <div class="pc-solve-wrap">
            <button type="button" class="pc-solve" onClick={solve}>
              {t('pc.solve')}
            </button>
            <p class={`pc-solve-msg ${solved?.rate === null ? 'is-bad' : ''}`} aria-live="polite">
              {solveMsg}
            </p>
          </div>
          <button
            type="button"
            class="lab-chip pc-toggle"
            aria-pressed={s.shock}
            onClick={() => set({ shock: !s.shock })}
          >
            <span class="pc-toggle-dot" aria-hidden="true" />
            {t('pc.shock', { drop: fmtPct(-SHOCK_DROP, 0) })}
          </button>
          <LabSlider
            id={`${uid}-shock`}
            label={t('pc.shockYear')}
            value={s.shockYear}
            {...PACING_RANGES.shockYear}
            valueText={fmtYear(s.shockYear)}
            disabled={!s.shock}
            base={B.shockYear}
            baseText={fmtYear(B.shockYear)}
            onInput={(shockYear) => set({ shockYear })}
          />
        </>
      }
      chart={
        <div ref={chartRef} class="pc-chart-wrap">
          <p class="pc-cap" aria-hidden="true">
            {t('pc.chartTitle')}
          </p>
          <PacingChart s={s} plan={plan} ghost={ghost} baseNav={baseNav} width={width} />
          <PacingLegend shock={s.shock} base={!atBase} />
        </div>
      }
      kpis={<KpiRow items={kpis} label={t('pc.kpis')} />}
      whatYouSee={pacingText(s, plan).map((l) => (
        <p key={l.key}>{t(l.key, l.vars)}</p>
      ))}
      table={<PacingTable s={s} plan={plan} />}
    />
  );
}
