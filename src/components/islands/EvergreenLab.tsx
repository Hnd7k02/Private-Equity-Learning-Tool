/**
 * Lab «evergreen» (docs/MASTER_PROMPT.md §8.7): Gate-Simulator and Secondary-Rechner on the dark
 * stage, two tabs (initial tab via `tab`: 'gate' | 'secondary').
 *
 * Gate: an evergreen fund with NAV 100. Per quarter a bar of everything requested (new requests
 * plus the queue carried in), filled blue up to what was paid; the unpaid rest is the hatched
 * queue, which flows as a ribbon into the next quarter. The gate is a dashed lid, the fill rate a
 * row of meters, the liquidity reserve a row of capsules that drains. All numbers from
 * simulateGate via src/lib/labs/evergreen.ts.
 *
 * Secondary: value of 100 invested at a price below (or above) NAV against 100 at NAV, and the
 * IRR by holding period (secondaryDiscount).
 *
 * Sliders follow without delay; scenario and tab switches morph (useTween, D-42).
 */
import type { JSX } from 'preact';
import { useId, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { LabSlider } from '@/components/lab/LabSlider';
import { Choice } from '@/components/lab/Choice';
import { KpiRow, type KpiDef } from '@/components/lab/Kpi';
import { tLab } from '@/components/lab/labText';
import { useElementWidth, usePrefersReducedMotion, useTween } from '@/components/ui/hooks';
import { evergreen as dict } from '@/i18n/dict/evergreen';
import { translator } from '@/i18n/types';
import { areaPath, linePath, polylineAt, scaleLinear, type Point } from '@/lib/chart';
import { fmtMultiple, fmtNumber, fmtPct, fmtPp, fmtYears } from '@/lib/format';
import {
  GATE_RANGES,
  GATE_SCENARIOS,
  GATE_SCENARIO_IDS,
  SEC_RANGES,
  SEC_SCENARIOS,
  SEC_SCENARIO_IDS,
  CALM_REQUESTS,
  GATE_BASE,
  firstSaleIndex,
  gateGeom,
  gateKpis,
  gateTip,
  isGateBase,
  gateText,
  irrByHolding,
  matchGateScenario,
  matchSecScenario,
  navPct,
  niceDomain,
  qLabel,
  runGate,
  secPaths,
  secText,
  waveQuarters,
  type GateLabState,
  type GateRun,
  type GateScenarioId,
  type SecLabState,
  type SecScenarioId,
} from '@/lib/labs/evergreen';
import { spreadLabels } from '@/lib/labs/spread-labels';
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

export type EvergreenTab = 'gate' | 'secondary';

export interface EvergreenLabProps {
  fullPage?: boolean;
  /** Initial tab: 'gate' (default) or 'secondary'. */
  tab?: string;
}

const SPRING_MS = 680;

/* ------------------------------------------------------------------ Gate chart */

interface GateChartProps {
  s: GateLabState;
  run: GateRun;
  width: number;
  uid: string;
}

const BASE_RUN = runGate(GATE_BASE);

function GateChart({ s, run, width, uid }: GateChartProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const cur = useChartCursor(run.rows.length);
  // base case as a ghost of the requested bars (off at base)
  const ghostRows = isGateBase(s) ? null : BASE_RUN.rows.slice(0, run.rows.length);
  const rows = run.rows;
  const K = 7;
  const flat = rows.flatMap((r) => [
    r.requested,
    r.paid,
    r.carried,
    r.cap,
    r.reserve,
    r.fill,
    r.fromReserve,
  ]);
  const tw = useTween(flat, SPRING_MS, rm);
  const vals = rows.map((_, i) => ({
    requested: tw[i * K] ?? 0,
    paid: tw[i * K + 1] ?? 0,
    carried: tw[i * K + 2] ?? 0,
    cap: tw[i * K + 3] ?? 0,
    reserve: tw[i * K + 4] ?? 0,
    fill: tw[i * K + 5] ?? 1,
    fromReserve: tw[i * K + 6] ?? 0,
  }));

  const W = Math.max(280, Math.round(width));
  const narrow = W < 520;
  const left = narrow ? 54 : 60;
  const right = W - (narrow ? 4 : 10);
  const top = 30;
  const base = top + (narrow ? 196 : 250);
  const g = gateGeom(vals, {
    width: W,
    left,
    right,
    top,
    base,
    noGate: s.noGate,
    domain: ghostRows ?? undefined,
  });
  const gy = (v: number) => g.base - (Math.max(0, v) / g.yMax) * (g.base - g.top);
  const xLab = base + 18;
  const fillY = base + 42;
  const meterY = base + 48;
  const resY = base + 66;
  const capsH = 10;
  const saleY = resY + capsH + 15;
  const firstSale = firstSaleIndex(run);
  const H = saleY + 6;
  const k = gateKpis(run);
  const q1 = rows[0]!;
  const wave = waveQuarters(s);
  const hatch = `${uid}-hatch`;
  const resMax = Math.max(run.reserveStart, 1e-9);

  const aria = t('eg.gate.aria', {
    n: rows.length,
    req: navPct(q1.requested),
    paid: navPct(q1.paid),
    fill: fmtPct(q1.fill, 1),
    queued: navPct(q1.queued),
    total: navPct(k.totalPaid),
    queue: navPct(k.finalQueue),
    reserve: navPct(k.reserveLeft),
  });

  // gate lid as a stepped line across all quarter slots
  let lid = '';
  if (!s.noGate) {
    g.bars.forEach((b, i) => {
      const x0 = g.left + g.slot * i + 2;
      const x1 = g.left + g.slot * (i + 1) - 2;
      lid += `M${x0.toFixed(1)},${b.yCap.toFixed(1)}H${x1.toFixed(1)}`;
    });
  }
  const lastBar = g.bars[g.bars.length - 1]!;
  const lidLabelY = Math.max(top + 2, lastBar.yCap - 7);

  // tooltip of the quarter under the cursor; the tip keeps clear of its whole column
  const idx = cur.index;
  const tip = idx !== null ? gateTip(run, idx, s.noGate) : null;
  const anchor: Box | null =
    idx !== null
      ? {
          x: g.bars[idx]!.x - 2,
          y: g.bars[idx]!.yReq - 4,
          w: g.bars[idx]!.w + 4,
          h: H - g.bars[idx]!.yReq,
        }
      : null;

  // callout at the first quarter that needs asset sales: the reserve is used up there
  const obstacles: Box[] = g.bars.map((b) => ({ x: b.x, y: b.yReq, w: b.w, h: base - b.yReq }));
  obstacles.push({ x: right - 150, y: lidLabelY - 12, w: 150, h: 16 });
  const sale = firstSale >= 0 ? g.bars[firstSale] : undefined;
  const saleCallout =
    sale && rows[firstSale]
      ? pickCallout(
          sale.cx,
          sale.yReq - 2,
          t('eg.co.sale', { q: qLabel(rows[firstSale]!.q) }),
          [
            ['n', 26],
            ['n', 50],
            ['n', 12],
          ],
          { x0: left, x1: right, y0: 2, y1: base - 4 },
          obstacles,
        )
      : null;

  return (
    <ChartFrame cursor={cur} label={t('eg.gate.group')} vbW={W} vbH={H} tip={tip} anchor={anchor}>
      <svg
        class="eg-svg"
        data-ct-svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        role="img"
        aria-label={aria}
      >
        <defs>
          <pattern
            id={hatch}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" class="eg-hatch-bg" />
            <line x1="0" y1="0" x2="0" y2="6" class="eg-hatch-line" />
          </pattern>
        </defs>

        {wave.length > 0 && (
          <g class="eg-wave">
            <rect
              x={g.left + g.slot * (wave[0]! - 1)}
              y={top - 18}
              width={g.slot * wave.length}
              height={base - top + 18}
              rx="8"
            />
            <text
              class="eg-wave-label"
              x={g.left + g.slot * (wave[0]! - 1 + wave.length / 2)}
              y={top - 6}
              text-anchor="middle"
            >
              {t('eg.gate.waveBand')}
            </text>
          </g>
        )}

        {g.ticks.map((tk) => (
          <g key={`t${tk.v}`}>
            <line
              class={tk.v === 0 ? 'zero-line' : 'grid-line'}
              x1={left}
              x2={right}
              y1={tk.y}
              y2={tk.y}
            />
            <text class="tick" x={left - 8} y={tk.y + 4} text-anchor="end">
              {fmtPct(tk.v / run.startNav, 0)}
            </text>
          </g>
        ))}

        {ghostRows && (
          <g class="ghost-in" data-ghost="">
            {ghostRows.map((r, i) => {
              const b = g.bars[i];
              if (!b) return null;
              const yq = gy(r.requested);
              return g.base - yq > 0.5 ? (
                <rect
                  key={`g${i}`}
                  class="ghost-bar"
                  x={b.x - 3}
                  y={yq}
                  width={b.w + 6}
                  height={g.base - yq}
                  rx={3}
                />
              ) : null;
            })}
          </g>
        )}
        {g.ribbons.map((pts, i) => {
          if (!pts) return null;
          const a = g.bars[i]!;
          const b = g.bars[i + 1]!;
          return (
            <line
              key={`r${i}`}
              class="eg-carry"
              x1={a.x + a.w}
              y1={a.yReq}
              x2={b.x}
              y2={b.yCarried}
            />
          );
        })}

        {g.bars.map((b, i) => {
          const v = vals[i]!;
          const queueH = Math.max(0, b.yPaid - b.yReq);
          const salesH = Math.max(0, b.yRes - b.yPaid);
          const resH = Math.max(0, base - b.yRes);
          return (
            <g key={`b${i}`} {...markProps(cur, i)}>
              {queueH > 0.5 && (
                <rect
                  class="eg-queue"
                  x={b.x}
                  y={b.yReq}
                  width={b.w}
                  height={queueH}
                  fill={`url(#${hatch})`}
                  rx="2"
                />
              )}
              {salesH > 0 && (
                <rect class="eg-paid" x={b.x} y={b.yPaid} width={b.w} height={salesH} rx="2" />
              )}
              {resH > 0 && (
                <rect class="eg-paid-res" x={b.x} y={b.yRes} width={b.w} height={resH} rx="2" />
              )}
              {v.carried > 1e-6 && base - b.yCarried > 3 && (
                <line
                  class="eg-carried"
                  x1={b.x + 2}
                  x2={b.x + b.w - 2}
                  y1={b.yCarried}
                  y2={b.yCarried}
                />
              )}
            </g>
          );
        })}

        {lid && <path class="eg-lid" d={lid} />}
        {!s.noGate ? (
          <text class="eg-lid-label eg-halo" x={right} y={lidLabelY} text-anchor="end">
            {t('eg.gate.lid', { gate: fmtPct(s.gate, 1) })}
          </text>
        ) : (
          <text class="eg-lid-label eg-halo" x={right} y={top - 6} text-anchor="end">
            {t('eg.gate.noLid')}
          </text>
        )}

        <line class="zero-line" x1={left} x2={right} y1={base} y2={base} />

        {g.bars.map((b, i) => (
          <text key={`x${i}`} class="tick" x={b.cx} y={xLab} text-anchor="middle">
            {qLabel(i + 1)}
          </text>
        ))}

        <text class="eg-row-label" x={0} y={fillY}>
          {t('eg.gate.rowFill')}
        </text>
        <text class="eg-row-label" x={0} y={resY + capsH - 1}>
          {t('eg.gate.rowReserve')}
        </text>

        {g.bars.map((b, i) => {
          const v = vals[i]!;
          const fill = Math.max(0, Math.min(1, v.fill));
          const res = Math.max(0, Math.min(1, v.reserve / resMax));
          const sold = rows[i] && rows[i]!.fromSales > 1e-9;
          const mw = Math.min(b.w + 6, g.slot - 4);
          const mx = b.cx - mw / 2;
          return (
            <g key={`m${i}`}>
              <text
                class={`eg-fill-text ${fill < 0.999 ? 'is-cut' : ''}`}
                x={b.cx}
                y={fillY}
                text-anchor="middle"
              >
                {fmtPct(v.fill, 0)}
              </text>
              <rect class="eg-meter-track" x={mx} y={meterY} width={mw} height="3" rx="1.5" />
              <rect class="eg-meter" x={mx} y={meterY} width={mw * fill} height="3" rx="1.5" />
              <rect
                class={`eg-caps-track ${sold ? 'is-sold' : ''}`}
                x={mx}
                y={resY}
                width={mw}
                height={capsH}
                rx={capsH / 2}
              />
              {res > 0.002 && (
                <rect
                  class="eg-caps"
                  x={mx + 1.5}
                  y={resY + 1.5}
                  width={Math.max(0, (mw - 3) * res)}
                  height={capsH - 3}
                  rx={(capsH - 3) / 2}
                />
              )}
            </g>
          );
        })}
        {firstSale >= 0 && g.bars[firstSale] && (
          <text
            class="eg-sale-label"
            x={
              firstSale === g.bars.length - 1
                ? right
                : Math.max(left, g.bars[firstSale]!.cx - g.slot / 2 + 2)
            }
            y={saleY}
            text-anchor={firstSale === g.bars.length - 1 ? 'end' : 'start'}
          >
            {t('eg.gate.sale')} ↑
          </text>
        )}
        {ghostRows && <SvgGhostKey x={right} y={12} />}
        {saleCallout && <ChartCallout key="sale" id="sale" c={saleCallout} tone="warn" />}
        {idx !== null && (
          <line
            class="ct-cross"
            x1={g.bars[idx]!.cx}
            x2={g.bars[idx]!.cx}
            y1={top - 18}
            y2={base}
          />
        )}
        {g.bars.map((_, i) => (
          <HitRect
            key={`h${i}`}
            i={i}
            x={g.left + g.slot * i}
            y={top - 18}
            w={g.slot}
            h={H - top + 18}
          />
        ))}
      </svg>
    </ChartFrame>
  );
}

function GateLegend({ s, uid }: { s: GateLabState; uid: string }): JSX.Element {
  return (
    <ul class="eg-legend" aria-label={t('eg.gate.legend')}>
      <li>
        <span class="eg-sw eg-sw-paid-res" aria-hidden="true" />
        {t('eg.gate.lg.paidRes')}
      </li>
      <li>
        <span class="eg-sw eg-sw-paid" aria-hidden="true" />
        {t('eg.gate.lg.paid')}
      </li>
      <li>
        <svg class="eg-sw-svg" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <rect
            x="0.5"
            y="0.5"
            width="13"
            height="13"
            rx="2"
            class="eg-queue"
            fill={`url(#${uid}-hatch)`}
          />
        </svg>
        {t('eg.gate.lg.queue')}
      </li>
      <li>
        <span class="eg-sw eg-sw-carry" aria-hidden="true" />
        {t('eg.gate.lg.carry')}
      </li>
      {!s.noGate && (
        <li>
          <span class="eg-sw eg-sw-lid" aria-hidden="true" />
          {t('eg.gate.lg.gate')}
        </li>
      )}
    </ul>
  );
}

function GateTable({ run }: { run: GateRun }): JSX.Element {
  const p = (x: number) => navPct(x, run.startNav, 2);
  return (
    <table class="data-table">
      <caption class="sr-only">{t('eg.gate.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('eg.gate.th.q')}</th>
          <th scope="col">{t('eg.gate.th.nav')}</th>
          <th scope="col">{t('eg.gate.th.new')}</th>
          <th scope="col">{t('eg.gate.th.carried')}</th>
          <th scope="col">{t('eg.gate.th.req')}</th>
          <th scope="col">{t('eg.gate.th.cap')}</th>
          <th scope="col">{t('eg.gate.th.paid')}</th>
          <th scope="col">{t('eg.gate.th.fill')}</th>
          <th scope="col">{t('eg.gate.th.queue')}</th>
          <th scope="col">{t('eg.gate.th.sales')}</th>
          <th scope="col">{t('eg.gate.th.reserve')}</th>
        </tr>
      </thead>
      <tbody>
        {run.rows.map((r) => (
          <tr key={r.q}>
            <th scope="row">{qLabel(r.q)}</th>
            <td>{p(r.navBefore)}</td>
            <td>{p(r.newRequests)}</td>
            <td>{p(r.carried)}</td>
            <td>{p(r.requested)}</td>
            <td>{p(r.cap)}</td>
            <td>{p(r.paid)}</td>
            <td>{fmtPct(r.fill, 2)}</td>
            <td>{p(r.queued)}</td>
            <td>{p(r.fromSales)}</td>
            <td>{p(r.reserve)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------- Secondary charts */

function sideOf(yLine: number, others: number[]): 'above' | 'below' {
  const above = yLine - 6;
  const below = yLine + 14;
  const dist = (y: number) => Math.min(...others.map((o) => Math.abs(o - y)), 999);
  return dist(below) >= dist(above) || dist(below) > 16 ? 'below' : 'above';
}

interface SecChartProps {
  s: SecLabState;
  width: number;
}

function SecCharts({ s, width }: SecChartProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const tw = useTween([s.price, s.growth, s.years], SPRING_MS, rm);
  const st: SecLabState = {
    price: tw[0] ?? s.price,
    growth: tw[1] ?? s.growth,
    years: tw[2] ?? s.years,
  };
  const paths = secPaths(st);
  const hold = irrByHolding(st.price, st.growth);
  const real = secPaths(s);
  const realHold = irrByHolding(s.price, s.growth);
  const maxN = SEC_RANGES.years.max;

  const wrapW = Math.max(280, Math.round(width));
  const wide = wrapW >= 660;
  const gap = 20;
  const w1 = wide ? Math.floor((wrapW - gap) * 0.58) : wrapW;
  const w2 = wide ? wrapW - gap - w1 : wrapW;
  const narrow1 = w1 < 420;
  const plotH1 = wide ? 230 : narrow1 ? 170 : 200;
  const plotH2 = wide ? 230 : narrow1 ? 130 : 150;

  // Chart 1: value of 100 invested
  const l1 = 40;
  const r1 = w1 - (narrow1 ? 46 : 56);
  const top = 26;
  const base1 = top + plotH1;
  const H1 = base1 + 34;
  const x1 = scaleLinear([0, maxN], [l1, r1]);
  // the paths if the stake were held to the end of the axis (drawn faintly after the sale)
  const full = secPaths({ ...st, years: maxN });
  const d1 = niceDomain([...paths.disc, ...paths.irrPath, ...full.disc, ...full.par], [100], 6);
  const y1 = scaleLinear([d1.lo, d1.hi], [base1, top]);
  const ptsDisc: Point[] = paths.t.map((k, i) => [x1(k), y1(paths.disc[i]!)]);
  const ptsPar: Point[] = paths.t.map((k, i) => [x1(k), y1(paths.par[i]!)]);
  const ptsIrr: Point[] = [];
  for (let k = 0; k <= 40; k++) {
    const tt = (st.years * k) / 40;
    ptsIrr.push([x1(tt), y1(100 * (1 + paths.result.irr) ** tt)]);
  }
  const endX = x1(st.years);
  const endDisc = paths.disc[paths.disc.length - 1]!;
  const endPar = paths.par[paths.par.length - 1]!;
  const after = full.t.flatMap((k, i) => (k > st.years + 1e-9 ? [i] : []));
  const contDisc: Point[] = [
    [endX, y1(endDisc)],
    ...after.map((i): Point => [x1(full.t[i]!), y1(full.disc[i]!)]),
  ];
  const contPar: Point[] = [
    [endX, y1(endPar)],
    ...after.map((i): Point => [x1(full.t[i]!), y1(full.par[i]!)]),
  ];
  const [lyDisc, lyPar] = spreadLabels([y1(endDisc) + 4, y1(endPar) + 4], 15, top + 8, base1 - 2);
  const stakeY = y1(100);
  const stakeSide = sideOf(stakeY, [
    y1(paths.disc[0]!),
    y1(paths.par[1] ?? 100),
    y1(paths.disc[1] ?? 100),
  ]);
  const dayOne = y1(paths.disc[0]!);
  const gain = st.price <= 1;

  // Chart 2: IRR by holding period
  const l2 = 46;
  const r2 = w2 - (narrow1 && !wide ? 50 : 54);
  const base2 = top + plotH2;
  const H2 = base2 + 34;
  const x2 = scaleLinear([1, maxN], [l2, r2]);
  const irrs = hold.map((h) => h.irr);
  const pars = hold.map((h) => h.irrPar);
  const d2 = niceDomain([...irrs, ...pars], [0], 4);
  const y2 = scaleLinear([d2.lo, d2.hi], [base2, top]);
  const xs2 = hold.map((h) => x2(h.n));
  const pIrr: Point[] = xs2.map((xx, i) => [xx, y2(irrs[i]!)]);
  const pPar: Point[] = xs2.map((xx, i) => [xx, y2(pars[i]!)]);
  const nowX = x2(Math.min(maxN, Math.max(1, st.years)));
  const nowIrrY = polylineAt(
    xs2,
    pIrr.map((p) => p[1]),
    nowX,
  );
  const nowParY = polylineAt(
    xs2,
    pPar.map((p) => p[1]),
    nowX,
  );
  const nowIrr = y2.invert(nowIrrY);
  const nowPar = y2.invert(nowParY);
  // the higher line gets its label above, the lower one below (they never cover each other)
  const discUp = nowIrrY <= nowParY;
  const clampY = (y: number) => Math.min(base2 + 4, Math.max(top + 6, y));
  const lyI = clampY(discUp ? nowIrrY - 9 : nowIrrY + 17);
  const lyP = clampY(discUp ? nowParY + 17 : nowParY - 9);
  const labelLeft = nowX > r2 - 56;

  const r = real.result;
  const aria1 = t('eg.sec.aria', {
    price: fmtPct(s.price, 0),
    growth: fmtPct(s.growth, 1),
    years: fmtYears(s.years),
    end: fmtNumber(real.disc[real.disc.length - 1]!, 'de', { digits: 1 }),
    moic: fmtMultiple(r.moic, 3),
    irr: fmtPct(r.irr, 2),
    endPar: fmtNumber(real.par[real.par.length - 1]!, 'de', { digits: 1 }),
    moicPar: fmtMultiple(r.proceeds, 3),
    irrPar: fmtPct(r.irrAtPar, 2),
  });
  const h1 = realHold[0]!;
  const hN = realHold[realHold.length - 1]!;
  const aria2 = t('eg.sec.aria2', {
    price: fmtPct(s.price, 0),
    n1: fmtYears(h1.n),
    irr1: fmtPct(h1.irr, 1),
    par1: fmtPct(h1.irrPar, 1),
    nMax: fmtYears(hN.n),
    irrN: fmtPct(hN.irr, 1),
    parN: fmtPct(hN.irrPar, 1),
  });

  const years = Array.from({ length: maxN + 1 }, (_, i) => i);

  return (
    <div class={`eg-sec-grid ${wide ? 'is-wide' : ''}`}>
      <figure class="eg-fig">
        <figcaption class="eg-cap">{t('eg.sec.chart1')}</figcaption>
        <svg
          class="eg-svg"
          viewBox={`0 0 ${w1} ${H1}`}
          width={w1}
          height={H1}
          role="img"
          aria-label={aria1}
        >
          {d1.ticks.map((v) => (
            <g key={`a${v}`}>
              <line class="grid-line" x1={l1} x2={r1} y1={y1(v)} y2={y1(v)} />
              <text class="tick" x={l1 - 8} y={y1(v) + 4} text-anchor="end">
                {fmtNumber(v)}
              </text>
            </g>
          ))}
          <line class="eg-stake" x1={l1} x2={r1} y1={stakeY} y2={stakeY} />
          <text
            class="eg-stake-label eg-halo"
            x={l1 + 18}
            y={stakeSide === 'below' ? stakeY + 14 : stakeY - 6}
          >
            {t('eg.sec.stake')}
          </text>
          <line class="eg-sell" x1={endX} x2={endX} y1={top - 4} y2={base1} />
          <text
            class="eg-sell-label"
            x={endX}
            y={top - 10}
            text-anchor={endX > r1 - 24 ? 'end' : endX < l1 + 24 ? 'start' : 'middle'}
          >
            {t('eg.sec.sell')}
          </text>
          {after.length > 0 && (
            <g class="eg-cont">
              <path class="eg-par-line" d={linePath(contPar)} />
              <path class="eg-disc-line" d={linePath(contDisc)} />
            </g>
          )}
          <path class="eg-irr-path" d={linePath(ptsIrr)} />
          <path class="eg-par-line" d={linePath(ptsPar)} />
          <path class="eg-disc-line" d={linePath(ptsDisc)} />
          <line
            class={`eg-dayone ${gain ? 'is-gain' : 'is-loss'}`}
            x1={x1(0) + 1}
            x2={x1(0) + 1}
            y1={stakeY}
            y2={dayOne}
          />
          {ptsPar.map(([x, y], i) =>
            Number.isInteger(paths.t[i]) ? (
              <circle key={`pp${i}`} class="eg-dot-par" cx={x} cy={y} r="2.5" />
            ) : null,
          )}
          {ptsDisc.map(([x, y], i) =>
            Number.isInteger(paths.t[i]) ? (
              <circle key={`pd${i}`} class="eg-dot-disc" cx={x} cy={y} r="3.2" />
            ) : null,
          )}
          <circle class="eg-end-disc" cx={endX} cy={y1(endDisc)} r="5" />
          <circle class="eg-end-par" cx={endX} cy={y1(endPar)} r="4" />
          <text class="eg-end-label is-disc eg-halo" x={endX + 9} y={lyDisc}>
            {fmtMultiple(endDisc / 100)}
          </text>
          <text class="eg-end-label is-par eg-halo" x={endX + 9} y={lyPar}>
            {fmtMultiple(endPar / 100)}
          </text>
          {years.map((k) => (
            <text key={`x${k}`} class="tick" x={x1(k)} y={base1 + 18} text-anchor="middle">
              {k}
            </text>
          ))}
          <text class="axis-label" x={r1} y={base1 + 32} text-anchor="end">
            {t('eg.sec.axisYears')}
          </text>
        </svg>
      </figure>
      <figure class="eg-fig">
        <figcaption class="eg-cap">{t('eg.sec.chart2')}</figcaption>
        <svg
          class="eg-svg"
          viewBox={`0 0 ${w2} ${H2}`}
          width={w2}
          height={H2}
          role="img"
          aria-label={aria2}
        >
          {d2.ticks.map((v) => (
            <g key={`b${v}`}>
              <line
                class={Math.abs(v) < 1e-12 ? 'zero-line' : 'grid-line'}
                x1={l2}
                x2={r2}
                y1={y2(v)}
                y2={y2(v)}
              />
              <text class="tick" x={l2 - 8} y={y2(v) + 4} text-anchor="end">
                {fmtPct(v, 0)}
              </text>
            </g>
          ))}
          <path class={`eg-gap ${gain ? 'is-gain' : 'is-loss'}`} d={areaPath(pIrr, pPar)} />
          <path class="eg-par-line" d={linePath(pPar)} />
          <path class="eg-disc-line" d={linePath(pIrr)} />
          <line class="eg-now" x1={nowX} x2={nowX} y1={top - 4} y2={base2} />
          <circle class="eg-end-par" cx={nowX} cy={nowParY} r="4" />
          <circle class="eg-end-disc" cx={nowX} cy={nowIrrY} r="5" />
          <text
            class="eg-end-label is-disc eg-halo"
            x={labelLeft ? nowX - 6 : nowX + 6}
            y={lyI}
            text-anchor={labelLeft ? 'end' : 'start'}
          >
            {fmtPct(nowIrr, 1)}
          </text>
          <text
            class="eg-end-label is-par eg-halo"
            x={labelLeft ? nowX - 6 : nowX + 6}
            y={lyP}
            text-anchor={labelLeft ? 'end' : 'start'}
          >
            {fmtPct(nowPar, 1)}
          </text>
          {hold.map((h) => (
            <text key={`n${h.n}`} class="tick" x={x2(h.n)} y={base2 + 18} text-anchor="middle">
              {h.n}
            </text>
          ))}
          <text class="axis-label" x={r2} y={base2 + 32} text-anchor="end">
            {t('eg.sec.axisYears')}
          </text>
        </svg>
      </figure>
    </div>
  );
}

function SecLegend({ s }: { s: SecLabState }): JSX.Element {
  const gain = s.price <= 1;
  return (
    <ul class="eg-legend" aria-label={t('eg.gate.legend')}>
      <li>
        <span class="eg-sw eg-sw-disc" aria-hidden="true" />
        {t('eg.sec.lg.disc', { price: fmtPct(s.price, 0) })}
      </li>
      <li>
        <span class="eg-sw eg-sw-par" aria-hidden="true" />
        {t('eg.sec.lg.par')}
      </li>
      <li>
        <span class="eg-sw eg-sw-irr" aria-hidden="true" />
        {t('eg.sec.lg.irr')}
      </li>
      <li>
        <span class={`eg-sw eg-sw-dayone ${gain ? 'is-gain' : 'is-loss'}`} aria-hidden="true" />
        {t('eg.sec.dayOne', { x: fmtPct(1 / s.price - 1, 1, true) })}
      </li>
      <li>
        <span class={`eg-sw eg-sw-gap ${gain ? 'is-gain' : 'is-loss'}`} aria-hidden="true" />
        {t('eg.sec.lg.gap')}
      </li>
    </ul>
  );
}

function SecTable({ s }: { s: SecLabState }): JSX.Element {
  const rows = irrByHolding(s.price, s.growth);
  const price = fmtPct(s.price, 0);
  return (
    <table class="data-table">
      <caption class="sr-only">{t('eg.sec.caption', { n: SEC_RANGES.years.max })}</caption>
      <thead>
        <tr>
          <th scope="col">{t('eg.sec.th.n')}</th>
          <th scope="col">{t('eg.sec.th.value', { price })}</th>
          <th scope="col">{t('eg.sec.th.moic')}</th>
          <th scope="col">{t('eg.sec.th.irr')}</th>
          <th scope="col">{t('eg.sec.th.valuePar')}</th>
          <th scope="col">{t('eg.sec.th.moicPar')}</th>
          <th scope="col">{t('eg.sec.th.irrPar')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.n} class={r.n === s.years ? 'is-current' : undefined}>
            <th scope="row">
              {fmtYears(r.n)}
              {r.n === s.years && <span class="eg-current"> · {t('eg.sec.current')}</span>}
            </th>
            <td>{fmtNumber(r.moic * 100, 'de', { digits: 1 })}</td>
            <td>{fmtMultiple(r.moic, 3)}</td>
            <td>{fmtPct(r.irr, 2)}</td>
            <td>{fmtNumber(r.moicPar * 100, 'de', { digits: 1 })}</td>
            <td>{fmtMultiple(r.moicPar, 3)}</td>
            <td>{fmtPct(r.irrPar, 2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------------------ Lab */

export default function EvergreenLab(props: EvergreenLabProps): JSX.Element {
  const uid = `eg-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const [tab, setTab] = useState<EvergreenTab>(props.tab === 'secondary' ? 'secondary' : 'gate');
  const [gs, setGs] = useState<GateLabState>({ ...GATE_SCENARIOS.basis });
  const [ss, setSs] = useState<SecLabState>({ ...SEC_SCENARIOS.referenz });
  const chartRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(chartRef, 640);

  const tabs = (
    <Choice<EvergreenTab>
      variant="segmented"
      label={t('eg.tabs')}
      value={tab}
      onChange={setTab}
      items={[
        { id: 'gate', label: t('eg.tab.gate') },
        { id: 'secondary', label: t('eg.tab.secondary') },
      ]}
    />
  );

  if (tab === 'gate') {
    const run = runGate(gs);
    const k = gateKpis(run);
    const B = GATE_SCENARIOS.basis;
    const k0 = gateKpis(runGate(B));
    const scenario = matchGateScenario(gs);
    const wave = waveQuarters(gs);
    const sc = (id: GateScenarioId) => ({
      id,
      label: t(`eg.gate.sc.${id}`),
      title: t(`eg.gate.sc.${id}.title`, {
        req: fmtPct(GATE_SCENARIOS[id].requests, 0),
        gate: fmtPct(GATE_SCENARIOS[id].gate, 1),
      }),
    });
    const kpis: KpiDef[] = [
      {
        id: 'paid',
        label: t('eg.gate.kpi.paid'),
        value: k.totalPaid,
        format: (v) => navPct(v),
        sub: t('eg.gate.kpi.paidSub', { req: navPct(k.totalRequested) }),
        tone: 'lp',
        base: k0.totalPaid,
        better: 'up',
      },
      {
        id: 'fill',
        label: t('eg.gate.kpi.fill'),
        value: k.fillQ1,
        format: (v) => fmtPct(v, 1),
        sub: t('eg.gate.kpi.fillSub'),
        base: k0.fillQ1,
        delta: (d) => fmtPp(d, 1),
        better: 'up',
      },
      {
        id: 'queue',
        label: t('eg.gate.kpi.queue'),
        value: k.finalQueue,
        format: (v) => navPct(v),
        sub: t('eg.gate.kpi.queueSub', { max: navPct(k.maxQueue) }),
        tone: k.finalQueue > 0.05 ? 'bad' : 'good',
        base: k0.finalQueue,
        better: 'down',
      },
      {
        id: 'reserve',
        label: t('eg.gate.kpi.reserve'),
        value: k.reserveLeft,
        format: (v) => navPct(v),
        sub:
          k.firstSaleQuarter !== null
            ? t('eg.gate.kpi.reserveSales', { q: qLabel(k.firstSaleQuarter) })
            : t('eg.gate.kpi.reserveOk'),
        tone: k.firstSaleQuarter !== null ? 'bad' : 'good',
        base: k0.reserveLeft,
        better: 'up',
      },
    ];
    const set = (patch: Partial<GateLabState>) => setGs((prev) => ({ ...prev, ...patch }));
    return (
      <LabShell
        id="evergreen"
        family="strategien"
        title={t('eg.title')}
        fullPage={props.fullPage}
        eyebrow={t('eg.gate.eyebrow')}
        scenarios={
          <div class="eg-head">
            {tabs}
            <Choice<GateScenarioId>
              label={t('eg.scenarios')}
              value={scenario}
              onChange={(id) => setGs({ ...GATE_SCENARIOS[id] })}
              custom
              onReset={() => setGs({ ...GATE_SCENARIOS.basis })}
              items={GATE_SCENARIO_IDS.map(sc)}
              size="sm"
            />
          </div>
        }
        controls={
          <>
            <div class="eg-field">
              <span class="eg-field-label" aria-hidden="true">
                {t('eg.gate.profile')}
              </span>
              <Choice<GateLabState['profile']>
                variant="segmented"
                size="sm"
                label={t('eg.gate.profile')}
                value={gs.profile}
                onChange={(profile) => set({ profile })}
                items={[
                  { id: 'flat', label: t('eg.gate.profile.flat') },
                  { id: 'wave', label: t('eg.gate.profile.wave') },
                ]}
              />
            </div>
            <LabSlider
              id={`${uid}-req`}
              label={
                gs.profile === 'wave' && wave.length > 0
                  ? t('eg.gate.requestsWave', {
                      from: qLabel(wave[0]!),
                      to: qLabel(wave[wave.length - 1]!),
                    })
                  : t('eg.gate.requests')
              }
              value={gs.requests}
              {...GATE_RANGES.requests}
              valueText={fmtPct(gs.requests, 0)}
              base={B.requests}
              baseText={fmtPct(B.requests, 0)}
              marks={gs.noGate ? [] : [{ value: gs.gate, label: tLab('lab.mark.gate') }]}
              hint={
                gs.profile === 'wave'
                  ? t('eg.gate.waveHint', { base: fmtPct(CALM_REQUESTS, 0) })
                  : t('eg.gate.requestsHint')
              }
              onInput={(requests) => set({ requests })}
            />
            <LabSlider
              id={`${uid}-gate`}
              label={t('eg.gate.gate')}
              value={gs.gate}
              {...GATE_RANGES.gate}
              valueText={gs.noGate ? t('eg.gate.gateOff') : fmtPct(gs.gate, 1)}
              disabled={gs.noGate}
              hint={gs.noGate ? t('eg.gate.noGateHint') : undefined}
              base={B.gate}
              baseText={fmtPct(B.gate, 1)}
              onInput={(gate) => set({ gate })}
            />
            <button
              type="button"
              class="lab-chip eg-toggle"
              aria-pressed={gs.noGate}
              onClick={() => set({ noGate: !gs.noGate })}
            >
              <span class="eg-toggle-dot" aria-hidden="true" />
              {t('eg.gate.noGate')}
            </button>
            <LabSlider
              id={`${uid}-res`}
              label={t('eg.gate.reserve')}
              value={gs.reserve}
              {...GATE_RANGES.reserve}
              valueText={fmtPct(gs.reserve, 0)}
              base={B.reserve}
              baseText={fmtPct(B.reserve, 0)}
              onInput={(reserve) => set({ reserve })}
            />
            <LabSlider
              id={`${uid}-q`}
              label={t('eg.gate.quarters')}
              value={gs.quarters}
              {...GATE_RANGES.quarters}
              valueText={t('eg.gate.quartersValue', { n: gs.quarters })}
              base={B.quarters}
              baseText={t('eg.gate.quartersValue', { n: B.quarters })}
              onInput={(quarters) => set({ quarters })}
            />
          </>
        }
        chart={
          <div ref={chartRef} class="eg-chart-wrap">
            <p class="eg-cap" aria-hidden="true">
              {t('eg.gate.axis')}
            </p>
            <GateChart s={gs} run={run} width={width} uid={uid} />
            <GateLegend s={gs} uid={uid} />
          </div>
        }
        kpis={<KpiRow items={kpis} label={t('eg.gate.kpis')} />}
        whatYouSee={gateText(gs, run).map((l) => (
          <p key={l.key}>{t(l.key, l.vars)}</p>
        ))}
        table={<GateTable run={run} />}
      />
    );
  }

  const r = secPaths(ss).result;
  const S0 = SEC_SCENARIOS.referenz;
  const r0 = secPaths(S0).result;
  const scenario = matchSecScenario(ss);
  const sc = (id: SecScenarioId) => {
    const c = SEC_SCENARIOS[id];
    return {
      id,
      label: t(`eg.sec.sc.${id}`),
      title: t(`eg.sec.sc.${id}.title`, {
        price: fmtPct(c.price, 0),
        growth: fmtPct(c.growth, 1),
        years: fmtYears(c.years),
      }),
    };
  };
  const gap = r.irr - r.irrAtPar;
  const kpis: KpiDef[] = [
    {
      id: 'moic',
      label: t('eg.sec.kpi.moic'),
      value: r.moic,
      format: (v) => fmtMultiple(v, 3),
      sub: t('eg.sec.kpi.moicSub', { moic: fmtMultiple(r.proceeds, 3) }),
      base: r0.moic,
      better: 'up',
    },
    {
      id: 'irr',
      label: t('eg.sec.kpi.irr'),
      value: r.irr,
      format: (v) => fmtPct(v, 2),
      sub: t('eg.sec.kpi.irrSub', { price: fmtPct(ss.price, 0) }),
      tone: 'lp',
      base: r0.irr,
      delta: (d) => fmtPp(d, 2),
      better: 'up',
    },
    {
      id: 'irrPar',
      label: t('eg.sec.kpi.irrPar'),
      value: r.irrAtPar,
      format: (v) => fmtPct(v, 2),
      sub: t('eg.sec.kpi.irrParSub'),
    },
    {
      id: 'gap',
      label: t('eg.sec.kpi.gap'),
      value: gap,
      format: (v) => fmtPp(v, 1),
      sub: t('eg.sec.kpi.gapSub'),
      tone: gap > 1e-9 ? 'good' : gap < -1e-9 ? 'bad' : 'default',
    },
  ];
  const setS = (patch: Partial<SecLabState>) => setSs((prev) => ({ ...prev, ...patch }));
  const priceHint =
    ss.price < 1 - 1e-9
      ? t('eg.sec.priceDiscount', { x: fmtPct(1 - ss.price, 0) })
      : ss.price > 1 + 1e-9
        ? t('eg.sec.pricePremium', { x: fmtPct(ss.price - 1, 0) })
        : t('eg.sec.pricePar');
  return (
    <LabShell
      id="evergreen"
      family="strategien"
      title={t('eg.title')}
      fullPage={props.fullPage}
      eyebrow={t('eg.sec.eyebrow')}
      scenarios={
        <div class="eg-head">
          {tabs}
          <Choice<SecScenarioId>
            label={t('eg.scenarios')}
            value={scenario}
            onChange={(id) => setSs({ ...SEC_SCENARIOS[id] })}
            custom
            onReset={() => setSs({ ...SEC_SCENARIOS.referenz })}
            items={SEC_SCENARIO_IDS.map(sc)}
            size="sm"
          />
        </div>
      }
      controls={
        <>
          <LabSlider
            id={`${uid}-price`}
            label={t('eg.sec.price')}
            value={ss.price}
            {...SEC_RANGES.price}
            valueText={fmtPct(ss.price, 0)}
            base={S0.price}
            baseText={fmtPct(S0.price, 0)}
            hint={priceHint}
            onInput={(price) => setS({ price })}
          />
          <LabSlider
            id={`${uid}-growth`}
            label={t('eg.sec.growth')}
            value={ss.growth}
            {...SEC_RANGES.growth}
            valueText={fmtPct(ss.growth, 1)}
            base={S0.growth}
            baseText={fmtPct(S0.growth, 1)}
            onInput={(growth) => setS({ growth })}
          />
          <LabSlider
            id={`${uid}-years`}
            label={t('eg.sec.years')}
            value={ss.years}
            {...SEC_RANGES.years}
            valueText={fmtYears(ss.years)}
            base={S0.years}
            baseText={fmtYears(S0.years)}
            onInput={(years) => setS({ years })}
          />
        </>
      }
      chart={
        <div ref={chartRef} class="eg-chart-wrap">
          <SecCharts s={ss} width={width} />
          <SecLegend s={ss} />
        </div>
      }
      kpis={<KpiRow items={kpis} label={t('eg.sec.kpis')} />}
      whatYouSee={secText(ss).map((l) => (
        <p key={l.key}>{t(l.key, l.vars)}</p>
      ))}
      table={<SecTable s={ss} />}
    />
  );
}
