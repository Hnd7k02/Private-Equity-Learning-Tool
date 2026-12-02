/**
 * Waterfall-Rechner (docs/MASTER_PROMPT.md §8.4, layout idea docs/design/A-Modul.dc.html, on the
 * dark stage). The four tiers are basins on the proceeds axis: the exit proceeds fill them from
 * left to right, a full basin overflows into the next («das Wasser fliesst»). Scenario chips and
 * the catch-up choice refill the basins tier by tier (CSS keyframes, 120 ms stagger, spring);
 * sliders redraw at once. Below: the two-deal example European vs. American with clawback.
 *
 * Numbers: src/lib/pm (singleDealWaterfall, americanVsEuropean) via src/lib/labs/waterfall.ts.
 */
import type { JSX } from 'preact';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { useElementWidth, usePrefersReducedMotion } from '@/components/ui/hooks';
import { waterfall as dict } from '@/i18n/dict/waterfall';
import { translator } from '@/i18n/types';
import { fmtMio, fmtMoney, fmtMultiple, fmtPct, fmtPp, fmtYear, fmtYears } from '@/lib/format';
import { overlaps, pickLabel, textSpan, textWidth } from '@/lib/labs/rendite-kit';
import {
  isWfBase,
  tierTip,
  CATCH_UP_OPTIONS,
  PAID_IN,
  WATERFALL_TYPES,
  WF_BASE,
  WF_RANGES,
  WF_SCENARIOS,
  WF_SCENARIO_IDS,
  axisLabels,
  cascadeGeometry,
  cascadeStreams,
  matchWfScenario,
  pathSteps,
  stepPath,
  timelineLayout,
  twoDealModel,
  twoDealStory,
  waterfallModel,
  waterfallStory,
  type Tier,
  type TwoDealModel,
  type WaterfallInputs,
  type WaterfallModel,
  type WaterfallType,
  type WfScenarioId,
} from '@/lib/labs/waterfall';
import { useSpringArray } from './useSpringArray';
import {
  ChartCallout,
  ChartFrame,
  HitRect,
  markProps,
  useChartCursor,
} from '@/components/lab/ChartTip';
import { GhostLegend } from '@/components/lab/GhostLegend';
import { pickCallout, type Box } from '@/lib/labs/chart-tip';
import { tLab } from '@/components/lab/labText';
import '@/styles/labs/waterfall.css';

const t = translator(dict, 'de');

export interface WaterfallLabProps {
  fullPage?: boolean;
  /** Initial waterfall type of the two-deal example: 'european' (default) or 'american'. */
  tab?: string;
}

const pct0 = (v: number) => fmtPct(v, 0);
const round2 = (v: number) => Math.round(v * 100) / 100;

function tierName(tier: Tier, m: WaterfallModel): string {
  const name =
    tier.id === 'capital'
      ? t('wf.tier.capital')
      : tier.id === 'hurdle'
        ? t('wf.tier.hurdle', { rate: pct0(m.inputs.hurdle) })
        : tier.id === 'catchUp'
          ? t('wf.tier.catchUp')
          : t('wf.tier.split');
  return t('wf.tier.name', { n: tier.n, name });
}

function tierRule(tier: Tier): string {
  if (!tier.rule) return tier.id === 'hurdle' ? t('wf.rule.noHurdle') : t('wf.rule.noCatchUp');
  if (tier.id === 'capital' || tier.id === 'hurdle') return t('wf.rule.lp', { p: pct0(1) });
  if (tier.id === 'catchUp') {
    return t('wf.rule.catchUp', { gp: pct0(tier.rule.gp), lp: pct0(tier.rule.lp) });
  }
  return t('wf.rule.split', { lp: pct0(tier.rule.lp), gp: pct0(tier.rule.gp) });
}

const amountText = (v: number) => (v > 0.5 ? fmtMoney(v) : t('wf.none'));

/* ---------- The cascade ---------- */

const WF_BASE_MODEL = waterfallModel(WF_BASE);

function Cascade(p: { m: WaterfallModel; flow: number; rm: boolean; label: string }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref, 720);
  const g = cascadeGeometry(p.m, width);
  const cur = useChartCursor(g.rows.length);
  // base split as a ghost (outline per tier plus a tick at the LP/GP boundary), off at base
  const ghost = isWfBase(p.m.inputs) ? null : WF_BASE_MODEL;
  const idx = cur.index;
  const tip = idx !== null ? tierTip(p.m, idx) : null;
  const anchorRow = idx !== null ? g.rows[idx] : undefined;
  const anchor: Box | null = anchorRow
    ? { x: 0, y: anchorRow.y + 2, w: g.width, h: anchorRow.barY + anchorRow.barH - anchorRow.y }
    : null;
  // «Hurdle verfehlt»: the catch-up basin stays empty
  const cuRow = g.rows[2];
  const missed =
    cuRow && cuRow.tier.rule && !p.m.result.hurdleMet && cuRow.tier.amount < 0.5
      ? pickCallout(
          g.x(cuRow.tier.start) + 2,
          cuRow.barY + cuRow.barH / 2,
          t('wf.co.miss'),
          [
            ['e', 14],
            ['e', 40],
          ],
          { x0: g.x0, x1: g.x1, y0: cuRow.y, y1: cuRow.barY + cuRow.barH + 6 },
          [{ x: g.x(p.m.proceeds) - 3, y: 0, w: 6, h: g.height }],
        )
      : null;
  const streams = cascadeStreams(g);
  const { x } = g;
  const xT = x(p.m.proceeds);
  const pillText =
    pickLabel(
      [
        t('wf.proceeds', { amount: fmtMoney(p.m.proceeds), moic: fmtMultiple(p.m.inputs.moic) }),
        t('wf.proceedsShort', { moic: fmtMultiple(p.m.inputs.moic) }),
      ],
      g.narrow ? 0 : g.width,
      11.5,
    ) ?? t('wf.proceedsShort', { moic: fmtMultiple(p.m.inputs.moic) });
  const pillW = textWidth(pillText, 11.5) + 20;
  const pillX = Math.min(Math.max(xT - pillW / 2, 0), g.width - pillW);
  const animate = p.flow > 0 && !p.rm;
  return (
    <div ref={ref} class="wf-cascade">
      <ChartFrame
        cursor={cur}
        label={t('wf.cascadeGroup')}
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
          aria-label={p.label}
        >
          {/* axis with ticks (USD) */}
          <line class="wf-axis" x1={g.x0} x2={g.x1} y1={g.axisY} y2={g.axisY} />
          {g.ticks.map((v) => (
            <line key={v} class="wf-tick-mark" x1={x(v)} x2={x(v)} y1={g.axisY} y2={g.axisY + 4} />
          ))}
          {axisLabels(g, (v) => (v === 0 ? fmtMoney(0) : fmtMio(v, 'USD', v % 1e6 ? 1 : 0))).map(
            (tl) => (
              <text key={tl.v} class="tick" x={tl.x} y={g.axisY + 17} text-anchor={tl.anchor}>
                {tl.text}
              </text>
            ),
          )}
          {/* basins: where each tier sits on the proceeds axis, dashed while empty */}
          {g.rows.map((row) => {
            const xa = x(row.tier.start);
            const xb = Math.min(g.x1, x(row.tier.end));
            if (xb - xa < 0.5) return null;
            return (
              <rect
                key={row.tier.id}
                class="wf-basin"
                x={xa}
                y={row.barY}
                width={xb - xa}
                height={row.barH}
                rx={5}
              />
            );
          })}
          {ghost && (
            <g class="ghost-in" data-ghost="">
              {ghost.tiers.map((bt, i) => {
                const row = g.rows[i];
                if (!row || bt.amount < 0.5) return null;
                const xa = x(bt.start);
                const xb = Math.min(g.x1, x(bt.start + bt.amount));
                const xs = Math.min(g.x1, x(bt.start + bt.lp));
                return (
                  <g key={bt.id}>
                    <rect
                      class="ghost-bar"
                      x={xa}
                      y={row.barY - 3}
                      width={Math.max(1, xb - xa)}
                      height={row.barH + 6}
                      rx={6}
                    />
                    {bt.gp > 0.5 && (
                      <line
                        class="ghost-line"
                        x1={xs}
                        x2={xs}
                        y1={row.barY - 6}
                        y2={row.barY + row.barH + 6}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}
          {/* the water: fills, streams and the proceeds line (refilled tier by tier on a scenario) */}
          <g key={p.flow} class={animate ? 'wf-anim' : undefined}>
            {g.rows.map((row, i) => {
              const tr = row.tier;
              const xa = x(tr.start);
              const xl = x(tr.start + tr.lp);
              const xg = x(tr.start + tr.lp + tr.gp);
              const lpPct = fmtPct(tr.lpShare);
              const gpPct = fmtPct(tr.gpShare);
              const fitLp = xl - xa >= textWidth(lpPct, 11) + 10;
              const fitGp = xg - xl >= textWidth(gpPct, 11) + 10;
              const yText = row.barY + row.barH / 2 + 4;
              return (
                <g
                  key={tr.id}
                  class="wf-fill"
                  style={{ '--i': i, transformOrigin: `${xa.toFixed(1)}px 0px` }}
                  {...markProps(cur, i)}
                >
                  {xl - xa > 0.25 && (
                    <rect class="wf-lp" x={xa} y={row.barY} width={xl - xa} height={row.barH} />
                  )}
                  {xg - xl > 0.25 && (
                    <rect class="wf-gp" x={xl} y={row.barY} width={xg - xl} height={row.barH} />
                  )}
                  {fitLp && (
                    <text class="wf-pct" x={(xa + xl) / 2} y={yText} text-anchor="middle">
                      {lpPct}
                    </text>
                  )}
                  {fitGp && (
                    <text class="wf-pct" x={(xl + xg) / 2} y={yText} text-anchor="middle">
                      {gpPct}
                    </text>
                  )}
                </g>
              );
            })}
            {streams.map((s) => (
              <g
                key={s.i}
                class="wf-stream-g"
                style={{ '--i': s.i, transformOrigin: `${s.x.toFixed(1)}px ${s.y0.toFixed(1)}px` }}
              >
                <line class="wf-stream" x1={s.x} x2={s.x} y1={s.y0} y2={s.y1 - 4} />
                <path
                  class="wf-stream-head"
                  d={`M${s.x - 4},${s.y1 - 7}L${s.x},${s.y1}L${s.x + 4},${s.y1 - 7}Z`}
                />
              </g>
            ))}
            <g class="wf-water-g" style={{ transformOrigin: `0px ${g.waterTop}px` }}>
              <line class="wf-water" x1={xT} x2={xT} y1={g.waterTop} y2={g.axisY} />
            </g>
          </g>
          {/* labels (no animation: they follow the sliders) */}
          <rect class="wf-pill" x={pillX} y={4} width={pillW} height={22} rx={11} />
          <text class="wf-pill-text" x={pillX + pillW / 2} y={19.5} text-anchor="middle">
            {pillText}
          </text>
          {g.rows.map((row) => {
            const tr = row.tier;
            const name = tierName(tr, p.m);
            const rule = tierRule(tr);
            const lp = t('wf.amount.lp', { v: amountText(tr.lp) });
            const gp = t('wf.amount.gp', { v: amountText(tr.gp) });
            return (
              <g key={tr.id} class="wf-labels">
                <text class="wf-name wf-halo" x={g.labelX} y={row.line1}>
                  {name}
                </text>
                <text class="wf-rule wf-halo" x={g.labelX} y={row.line2}>
                  {rule}
                </text>
                <text
                  class="wf-amt wf-amt-lp wf-halo"
                  x={g.amountX}
                  y={row.line1}
                  text-anchor="end"
                >
                  {lp}
                </text>
                <text
                  class="wf-amt wf-amt-gp wf-halo"
                  x={g.amountX}
                  y={row.line2}
                  text-anchor="end"
                >
                  {gp}
                </text>
              </g>
            );
          })}
          {missed && <ChartCallout key="miss" id="miss" c={missed} />}
          {g.rows.map((row, i) => (
            <HitRect
              key={`h${row.tier.id}`}
              i={i}
              x={0}
              y={row.y}
              w={g.width}
              h={row.barY + row.barH - row.y + 4}
            />
          ))}
        </svg>
      </ChartFrame>
      <ul class="wf-legend" aria-label={t('wf.legend')}>
        <li>
          <span class="wf-sw wf-sw-lp" aria-hidden="true" />
          {t('wf.legend.lp')}
        </li>
        <li>
          <span class="wf-sw wf-sw-gp" aria-hidden="true" />
          {t('wf.legend.gp')}
        </li>
        <li>
          <span class="wf-sw wf-sw-basin" aria-hidden="true" />
          {t('wf.legend.basin')}
        </li>
        <li>
          <span class="wf-sw wf-sw-water" aria-hidden="true" />
          {t('wf.legend.water')}
        </li>
        <li>
          <GhostLegend show={!!ghost} />
        </li>
      </ul>
    </div>
  );
}

/* ---------- Two deals: European vs. American ---------- */

function Timeline(p: { d: TwoDealModel; type: WaterfallType; rm: boolean }): JSX.Element {
  const { d, type } = p;
  const ref = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const width = useElementWidth(ref, 640);
  const L = timelineLayout(d, width);
  const { x, y } = L;
  const path = useSpringArray(d.carryPath[type], type, p.rm);
  const r = d.result;
  const n = d.lastYear;
  const yAllowed = y(r.allowed);
  const line = stepPath(path, x, y);
  const area = `${line}V${L.base.toFixed(1)}H${x(0).toFixed(1)}Z`;
  const pA = d.params;
  const money = (v: number) => fmtMoney(v);
  const avail = L.width - 32;
  const titleFont = 10.5;
  const titleA =
    pickLabel(
      [
        t('wf.two.dealLong', {
          name: 'A',
          invest: money(pA.aIn),
          out: money(pA.aOut),
          moic: fmtMultiple(d.moicA),
        }),
        t('wf.two.deal', { name: 'A', moic: fmtMultiple(d.moicA) }),
      ],
      avail,
      titleFont,
    ) ?? '';
  const titleB =
    pickLabel(
      [
        t('wf.two.dealLong', {
          name: 'B',
          invest: money(pA.bIn),
          out: money(pA.bOut),
          moic: fmtMultiple(d.moicB),
        }),
        t('wf.two.deal', { name: 'B', moic: fmtMultiple(d.moicB) }),
      ],
      avail,
      titleFont,
    ) ?? '';
  // exit labels: right of the exit dot on the bar line, else right-aligned on the title line
  const exitLabel = (
    year: number,
    amount: number,
    laneY: number,
    titleY: number,
    title: string,
  ) => {
    const text = t('wf.two.exit', { amount: money(amount) });
    const w = textWidth(text, 11);
    const xd = x(year);
    if (xd + 12 + w <= L.width - 2)
      return { text, x: xd + 12, y: laneY + 4, anchor: 'start' as const };
    const titleEnd = 16 + textWidth(title, titleFont);
    if (!overlaps(xd - w, xd, 16, titleEnd, 12)) {
      return { text, x: xd, y: titleY, anchor: 'end' as const };
    }
    return null;
  };
  const exA = exitLabel(pA.aYear, pA.aOut, L.laneA, L.titleA, titleA);
  const exB = exitLabel(pA.bYear, pA.bOut, L.laneB, L.titleB, titleB);
  // carry labels at the steps of the selected path
  const target = d.carryPath[type];
  const steps = pathSteps(target);
  type Lbl = {
    key: string;
    text: string;
    x: number;
    y: number;
    anchor: 'start' | 'end';
    cls: string;
  };
  const labels: Lbl[] = [];
  for (const [yr, delta] of steps) {
    const xs = x(yr);
    if (delta > 0) {
      const text = t('wf.two.plus', { amount: money(delta) });
      const w = textWidth(text, 11);
      const right = xs + 8 + w <= L.width - 4;
      labels.push({
        key: `plus${yr}`,
        text,
        x: right ? xs + 8 : xs - 8,
        y: y(target[yr]!) - 8,
        anchor: right ? 'start' : 'end',
        cls: 'wf-tl-gp',
      });
    } else {
      labels.push({
        key: `claw${yr}`,
        text: t('wf.two.clawbackLabel', { amount: fmtMoney(delta) }),
        x: xs - 8,
        y: (y(target[yr - 1]!) + y(target[yr]!)) / 2 + 4,
        anchor: 'end',
        cls: 'wf-tl-claw',
      });
      labels.push({
        key: `net${yr}`,
        text: t('wf.two.net', { amount: money(target[yr]!) }),
        x: xs - 8,
        y: y(target[yr]!) + 15,
        anchor: 'end',
        cls: 'wf-tl-gp',
      });
    }
  }
  const allowedText = t('wf.two.allowed', { amount: money(r.allowed) });
  const allowedSpan = textSpan(x(0) + 2, textWidth(allowedText, 11), 'start');
  const allowedY = yAllowed + 15;
  const showAllowed = !labels.some(
    (l) =>
      Math.abs(l.y - allowedY) < 13 &&
      overlaps(...textSpan(l.x, textWidth(l.text, 11), l.anchor), ...allowedSpan, 8),
  );
  const eventYears = steps.map(([yr]) => yr);
  const aria =
    type === 'american'
      ? t('wf.two.ariaAmerican', {
          from: fmtYear(0),
          to: fmtYear(n),
          yearA: fmtYear(pA.aYear),
          yearB: fmtYear(pA.bYear),
          moicA: fmtMultiple(d.moicA),
          moicB: fmtMultiple(d.moicB),
          carry: money(r.americanGpYear2),
          clawback: money(r.clawback),
          net: money(d.totals.gp.american),
        })
      : t('wf.two.ariaEuropean', {
          from: fmtYear(0),
          to: fmtYear(n),
          yearA: fmtYear(pA.aYear),
          yearB: fmtYear(pA.bYear),
          moicA: fmtMultiple(d.moicA),
          moicB: fmtMultiple(d.moicB),
          net: money(d.totals.gp.european),
        });
  const years = Array.from({ length: n + 1 }, (_, i) => i);
  return (
    <div ref={ref} class="wf-timeline">
      <svg
        viewBox={`0 0 ${L.width} ${L.height}`}
        width={L.width}
        height={L.height}
        role="img"
        aria-label={aria}
      >
        <defs>
          <pattern
            id={`wf-hatch-${uid}`}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="6" class="wf-hatch-line" />
          </pattern>
          <clipPath id={`wf-above-${uid}`}>
            <rect x="0" y="0" width={L.width} height={Math.max(0, yAllowed)} />
          </clipPath>
        </defs>
        {/* year guides */}
        {[pA.aYear, pA.bYear].map((yr) => (
          <line
            key={yr}
            class="wf-guide"
            x1={x(yr)}
            x2={x(yr)}
            y1={yr === pA.aYear ? L.laneA : L.laneB}
            y2={L.base}
          />
        ))}
        {/* deal lanes */}
        <text class="wf-lane-title" x={16} y={L.titleA}>
          {titleA}
        </text>
        <rect
          class="wf-deal"
          x={x(0)}
          y={L.laneA - 4}
          width={x(pA.aYear) - x(0)}
          height={8}
          rx={4}
        />
        <circle class="wf-dot-call" cx={x(0)} cy={L.laneA} r={5} />
        <circle class="wf-dot-dist" cx={x(pA.aYear)} cy={L.laneA} r={6} />
        {exA && (
          <text class="wf-tl-text wf-halo" x={exA.x} y={exA.y} text-anchor={exA.anchor}>
            {exA.text}
          </text>
        )}
        <text class="wf-lane-title" x={16} y={L.titleB}>
          {titleB}
        </text>
        <rect
          class="wf-deal"
          x={x(0)}
          y={L.laneB - 4}
          width={x(pA.bYear) - x(0)}
          height={8}
          rx={4}
        />
        <circle class="wf-dot-call" cx={x(0)} cy={L.laneB} r={5} />
        <circle class="wf-dot-dist" cx={x(pA.bYear)} cy={L.laneB} r={6} />
        {exB && (
          <text class="wf-tl-text wf-halo" x={exB.x} y={exB.y} text-anchor={exB.anchor}>
            {exB.text}
          </text>
        )}
        {/* carry lane */}
        <text class="wf-lane-title" x={16} y={L.titleCarry}>
          {t('wf.two.carryLane')}
        </text>
        <path class="wf-carry-area" d={area} />
        <path
          class="wf-risk"
          d={area}
          fill={`url(#wf-hatch-${uid})`}
          clip-path={`url(#wf-above-${uid})`}
        />
        <line class="wf-allowed" x1={x(0)} x2={x(n)} y1={yAllowed} y2={yAllowed} />
        <path class="wf-carry-line" d={line} />
        {eventYears.map((yr) => (
          <circle key={yr} class="wf-carry-dot" cx={x(yr)} cy={y(path[yr] ?? 0)} r={4.5} />
        ))}
        <line class="wf-axis" x1={x(0)} x2={x(n)} y1={L.base} y2={L.base} />
        {years.map((yr) => (
          <text key={yr} class="tick" x={x(yr)} y={L.tickY} text-anchor="middle">
            {fmtYear(yr, true)}
          </text>
        ))}
        <g key={type} class={p.rm ? undefined : 'wf-fade'}>
          {showAllowed && (
            <text class="wf-tl-text wf-halo" x={allowedSpan[0]} y={allowedY}>
              {allowedText}
            </text>
          )}
          {labels.map((l) => (
            <text
              key={l.key}
              class={`wf-tl-text wf-halo ${l.cls}`}
              x={l.x}
              y={l.y}
              text-anchor={l.anchor}
            >
              {l.text}
            </text>
          ))}
        </g>
      </svg>
      <ul class="wf-legend" aria-label={t('wf.legend')}>
        <li>
          <span class="wf-sw wf-sw-call" aria-hidden="true" />
          {t('wf.two.legend.invest')}
        </li>
        <li>
          <span class="wf-sw wf-sw-dist" aria-hidden="true" />
          {t('wf.two.legend.exit')}
        </li>
        <li>
          <span class="wf-sw wf-sw-carry" aria-hidden="true" />
          {t('wf.two.legend.carry')}
        </li>
        <li>
          <span class="wf-sw wf-sw-allowed" aria-hidden="true" />
          {t('wf.two.legend.allowed')}
        </li>
        {type === 'american' && (
          <li>
            <span class="wf-sw wf-sw-risk" aria-hidden="true" />
            {t('wf.two.legend.risk')}
          </li>
        )}
      </ul>
    </div>
  );
}

function TwoDeals(p: {
  d: TwoDealModel;
  type: WaterfallType;
  onType: (v: WaterfallType) => void;
  rm: boolean;
}): JSX.Element {
  const { d, type } = p;
  const r = d.result;
  const pA = d.params;
  const early = d.rows.find((row) => row.year === pA.aYear)?.gp[type] ?? 0;
  const claw = type === 'american' ? -r.clawback : 0;
  const kpis: KpiDef[] = [
    {
      id: 'two-early',
      label: t('wf.two.kpi.early', { year: fmtYear(pA.aYear) }),
      value: early,
      format: (v) => fmtMoney(v),
      sub: t('wf.two.kpi.earlySub'),
      tone: 'gp',
      main: false,
    },
    {
      id: 'two-claw',
      label: t('wf.two.kpi.clawback'),
      value: claw,
      format: (v) => fmtMoney(v),
      sub:
        claw < 0
          ? t('wf.two.kpi.clawSub', { year: fmtYear(d.lastYear) })
          : t('wf.two.kpi.clawNone'),
      tone: claw < 0 ? 'bad' : 'default',
      main: false,
    },
    {
      id: 'two-net',
      label: t('wf.two.kpi.net'),
      value: d.totals.gp[type],
      format: (v) => fmtMoney(v),
      sub: t('wf.two.kpi.netSub', { rate: pct0(pA.carry), profit: fmtMoney(r.fundProfit) }),
      tone: 'gp',
      main: false,
    },
  ];
  return (
    <div class="wf-two" data-type={type}>
      <div class="wf-two-head">
        <div>
          <p class="wf-two-title">{t('wf.two.title')}</p>
          <p class="wf-two-sub">
            {t('wf.two.sub', {
              invest: fmtMoney(pA.aIn),
              hurdle: pct0(pA.hurdle),
              carry: pct0(pA.carry),
              catchUp: pct0(pA.catchUp),
            })}
          </p>
        </div>
        <Choice<WaterfallType>
          variant="segmented"
          label={t('wf.two.toggle')}
          value={type}
          onChange={p.onType}
          items={WATERFALL_TYPES.map((k) => ({ id: k, label: t(`wf.type.${k}`) }))}
        />
      </div>
      <div class="wf-two-body">
        <Timeline d={d} type={type} rm={p.rm} />
        <div class="wf-two-side">
          <KpiRow items={kpis} label={t('wf.two.kpis')} />
          <div class="wf-two-text" aria-live="polite">
            {twoDealStory(d, type).map((s) => (
              <p key={s.key}>{t(s.key, s.vars)}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- The lab ---------- */

export default function WaterfallLab(props: WaterfallLabProps): JSX.Element {
  const [inp, setInp] = useState<WaterfallInputs>({ ...WF_BASE });
  const [flow, setFlow] = useState(0);
  const [type, setType] = useState<WaterfallType>(
    props.tab === 'american' ? 'american' : 'european',
  );
  const rm = usePrefersReducedMotion();
  const m = useMemo(
    () => waterfallModel(inp),
    [inp.moic, inp.years, inp.hurdle, inp.carry, inp.catchUp],
  );
  const d = useMemo(() => twoDealModel(), []);
  const r = m.result;
  const scenario = matchWfScenario(inp);
  const set = (patch: Partial<WaterfallInputs>) => setInp((prev) => ({ ...prev, ...patch }));
  const pick = (id: WfScenarioId) => {
    setInp({ ...WF_SCENARIOS[id] });
    setFlow((f) => f + 1);
  };
  // A page can set a scenario from outside: dispatch
  // `new CustomEvent('dp:lab-preset', { detail: { scenario: 'miss' } })` on the lab root
  // ([data-lab="waterfall"]). Unknown ids are ignored.
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = anchor.current?.closest('[data-lab="waterfall"]');
    if (!root) return;
    const onPreset = (e: Event) => {
      const id = (e as CustomEvent<{ scenario?: string }>).detail?.scenario;
      if (id && (WF_SCENARIO_IDS as readonly string[]).includes(id)) pick(id as WfScenarioId);
    };
    root.addEventListener('dp:lab-preset', onPreset);
    return () => root.removeEventListener('dp:lab-preset', onPreset);
  }, []);
  const status = r.hurdleMet ? t('wf.status.met') : t('wf.status.miss');
  const chartLabel = t('wf.chartLabel', {
    proceeds: fmtMoney(m.proceeds),
    moic: fmtMultiple(inp.moic),
    tiers: m.tiers
      .map((tr) =>
        t('wf.chartTier', { name: tierName(tr, m), lp: fmtMoney(tr.lp), gp: fmtMoney(tr.gp) }),
      )
      .join('; '),
    lp: fmtMoney(r.lp),
    gp: fmtMoney(r.gp),
    status,
  });
  const scenarioLabel = (id: WfScenarioId) => {
    const s = WF_SCENARIOS[id];
    if (id === 'miss') return t('wf.sc.miss', { moic: fmtMultiple(s.moic, 1) });
    if (id === 'homerun') return t('wf.sc.homerun', { moic: fmtMultiple(s.moic, 1) });
    return id === 'base' ? t('wf.sc.base') : t('wf.sc.noCatchUp');
  };
  const scenarioTitle = (id: WfScenarioId) => {
    const s = WF_SCENARIOS[id];
    return t('wf.sc.title', {
      moic: fmtMultiple(s.moic),
      years: fmtYears(s.years),
      hurdle: pct0(s.hurdle),
      carry: pct0(s.carry),
      catchUp: pct0(s.catchUp),
    });
  };
  const r0 = useMemo(() => waterfallModel(WF_BASE).result, []);
  const kpis: KpiDef[] = [
    {
      id: 'lp',
      label: t('wf.kpi.lp'),
      value: r.lp,
      format: (v) => fmtMoney(v),
      sub: t('wf.kpi.lpSub', { moic: fmtMultiple(r.lpMoic), irr: fmtPct(r.lpIrr) }),
      tone: 'lp',
      base: r0.lp,
      better: 'up',
    },
    {
      id: 'gp',
      label: t('wf.kpi.gp'),
      value: r.gp,
      format: (v) => fmtMoney(v),
      sub: t('wf.kpi.gpSub', { share: fmtPct(r.gpShare) }),
      tone: 'gp',
      base: r0.gp,
    },
    {
      id: 'irr',
      label: t('wf.kpi.irr'),
      value: r.lpIrr,
      format: (v) => fmtPct(v),
      sub: t('wf.kpi.irrSub', { irr: fmtPct(m.grossIrr) }),
      tone: r.lpIrr < 0 ? 'bad' : 'good',
      base: r0.lpIrr,
      delta: (dd) => fmtPp(dd),
      better: 'up',
    },
  ];
  const twoRows = d.rows;
  return (
    <LabShell
      id="waterfall"
      family="rendite"
      title={t('wf.title')}
      fullPage={props.fullPage}
      eyebrow={t('wf.eyebrow', { amount: fmtMoney(PAID_IN) })}
      scenarios={
        <Choice<WfScenarioId>
          label={t('wf.scenarios')}
          value={scenario}
          onChange={pick}
          custom
          onReset={() => pick('base')}
          items={WF_SCENARIO_IDS.map((id) => ({
            id,
            label: scenarioLabel(id),
            title: scenarioTitle(id),
          }))}
        />
      }
      controls={
        <>
          <LabSlider
            id="wf-moic"
            label={t('wf.moic')}
            value={inp.moic}
            min={WF_RANGES.moic.min}
            max={WF_RANGES.moic.max}
            step={WF_RANGES.moic.step}
            valueText={fmtMultiple(inp.moic)}
            onInput={(v) => set({ moic: round2(v) })}
            base={WF_BASE.moic}
            baseText={fmtMultiple(WF_BASE.moic)}
            marks={[
              { value: 1, label: tLab('lab.mark.capitalBack') },
              { value: 1 + r.prefFull / PAID_IN, label: tLab('lab.mark.hurdle') },
            ]}
          />
          <LabSlider
            id="wf-years"
            label={t('wf.years')}
            value={inp.years}
            min={WF_RANGES.years.min}
            max={WF_RANGES.years.max}
            step={WF_RANGES.years.step}
            valueText={fmtYears(inp.years)}
            onInput={(v) => set({ years: Math.round(v) })}
            base={WF_BASE.years}
            baseText={fmtYears(WF_BASE.years)}
          />
          <LabSlider
            id="wf-hurdle"
            label={t('wf.hurdle')}
            value={Math.round(inp.hurdle * 100)}
            min={WF_RANGES.hurdle.min * 100}
            max={WF_RANGES.hurdle.max * 100}
            step={WF_RANGES.hurdle.step * 100}
            valueText={pct0(inp.hurdle)}
            onInput={(v) => set({ hurdle: Math.round(v) / 100 })}
            base={Math.round(WF_BASE.hurdle * 100)}
            baseText={pct0(WF_BASE.hurdle)}
          />
          <LabSlider
            id="wf-carry"
            label={t('wf.carry')}
            value={Math.round(inp.carry * 100)}
            min={WF_RANGES.carry.min * 100}
            max={WF_RANGES.carry.max * 100}
            step={WF_RANGES.carry.step * 100}
            valueText={pct0(inp.carry)}
            onInput={(v) => set({ carry: Math.round(v) / 100 })}
            base={Math.round(WF_BASE.carry * 100)}
            baseText={pct0(WF_BASE.carry)}
          />
          <div class="wf-cu">
            <span class="wf-cu-label" aria-hidden="true">
              {t('wf.catchUp')}
            </span>
            <Choice<string>
              variant="segmented"
              label={t('wf.catchUp')}
              value={String(Math.round(inp.catchUp * 100))}
              onChange={(id) => {
                set({ catchUp: Number(id) / 100 });
                setFlow((f) => f + 1);
              }}
              items={CATCH_UP_OPTIONS.map((c) => ({
                id: String(Math.round(c * 100)),
                label: pct0(c),
              }))}
            />
            <span class="lab-slider-hint">{t('wf.catchUpHint')}</span>
          </div>
        </>
      }
      chart={
        <>
          <span ref={anchor} hidden />
          <Cascade m={m} flow={flow} rm={rm} label={chartLabel} />
        </>
      }
      kpis={
        <div class="wf-results">
          <KpiRow items={kpis} label={t('wf.kpis')} />
          <p
            class={`wf-status ${r.hurdleMet ? 'is-met' : 'is-miss'}`}
            data-status={r.hurdleMet ? 'met' : 'miss'}
          >
            {r.hurdleMet ? (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4L21 19.5H3Z" />
                <path d="M12 10v4.5M12 17v.5" />
              </svg>
            )}
            {status}
          </p>
        </div>
      }
      extra={<TwoDeals d={d} type={type} onType={setType} rm={rm} />}
      whatYouSee={waterfallStory(m).map((s) => (
        <p key={s.key}>{t(s.key, s.vars)}</p>
      ))}
      table={
        <>
          <table class="data-table">
            <caption>{t('wf.table.caption', { proceeds: fmtMoney(m.proceeds) })}</caption>
            <thead>
              <tr>
                <th scope="col">{t('wf.table.tier')}</th>
                <th scope="col">{t('wf.table.lp')}</th>
                <th scope="col">{t('wf.table.gp')}</th>
                <th scope="col">{t('wf.table.sum')}</th>
                <th scope="col">{t('wf.table.share')}</th>
              </tr>
            </thead>
            <tbody>
              {m.tiers.map((tr) => (
                <tr key={tr.id}>
                  <th scope="row" class="txt">
                    {tierName(tr, m)}
                  </th>
                  <td>{fmtMoney(tr.lp)}</td>
                  <td>{fmtMoney(tr.gp)}</td>
                  <td>{fmtMoney(tr.amount)}</td>
                  <td>{fmtPct(tr.lpShare + tr.gpShare)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" class="txt">
                  {t('wf.table.total')}
                </th>
                <td>{fmtMoney(r.lp)}</td>
                <td>{fmtMoney(r.gp)}</td>
                <td>{fmtMoney(r.lp + r.gp)}</td>
                <td>{fmtPct(m.proceeds > 0 ? (r.lp + r.gp) / m.proceeds : 0)}</td>
              </tr>
            </tbody>
          </table>
          <table class="data-table wf-table-two">
            <caption>{t('wf.table.twoCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('wf.table.year')}</th>
                <th scope="col">{t('wf.table.event')}</th>
                {WATERFALL_TYPES.flatMap((k) =>
                  (['LP', 'GP'] as const).map((party) => (
                    <th key={`${k}${party}`} scope="col">
                      {t('wf.table.col', { type: t(`wf.type.${k}`), party })}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {twoRows.map((row) => (
                <tr key={row.year}>
                  <th scope="row" class="txt">
                    {fmtYear(row.year)}
                  </th>
                  <td class="wf-ev txt">{row.events.map((e) => t(`wf.ev.${e}`)).join(' · ')}</td>
                  {WATERFALL_TYPES.flatMap((k) => [
                    <td key={`${k}lp`}>{fmtMoney(row.lp[k])}</td>,
                    <td key={`${k}gp`}>{fmtMoney(row.gp[k])}</td>,
                  ])}
                </tr>
              ))}
              <tr>
                <th scope="row" class="txt">
                  {t('wf.table.total')}
                </th>
                <td />
                {WATERFALL_TYPES.flatMap((k) => [
                  <td key={`${k}lp`}>{fmtMoney(d.totals.lp[k])}</td>,
                  <td key={`${k}gp`}>{fmtMoney(d.totals.gp[k])}</td>,
                ])}
              </tr>
            </tbody>
          </table>
        </>
      }
    />
  );
}
