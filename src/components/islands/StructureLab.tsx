/**
 * Struktur-Schema (lab «fondsstruktur», docs/MASTER_PROMPT.md §8.10): LPs, GP, Fonds, Management
 * Company and Portfoliofirmen as real buttons over an SVG of the money flows. A stepper reveals the
 * seven flows one after the other (or all at once); the active flow is drawn, then dots run along
 * it in its colour. Arrow widths follow the amounts of the example fund (calculation core), so the
 * diagram reads like a small Sankey. Tapping a node opens its role. Below the stage, light: the
 * key clauses of the fund agreement as disclosure cards.
 */
import type { JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { Ticker } from '@/components/lab/Ticker';
import { useElementWidth, usePrefersReducedMotion } from '@/components/ui/hooks';
import { fondsstruktur as dict } from '@/i18n/dict/fondsstruktur';
import { translator } from '@/i18n/types';
import { fmtMoney, fmtMultiple, fmtPct, fmtYears } from '@/lib/format';
import { EXAMPLE_FUND, exampleFund } from '@/lib/pm';
import {
  FLOW_STEPS,
  NODE_IDS,
  STATIC_LINKS,
  STEP_COUNT,
  activeNodes,
  allFlowGeometry,
  clampStep,
  flowAmounts,
  flowStates,
  linkSegment,
  placeLabels,
  schemaLayout,
  type FlowDef,
  type FlowId,
  type FlowKind,
  type NodeId,
} from '@/lib/labs/fondsstruktur';
import '@/styles/labs/fondsstruktur.css';

const t = translator(dict, 'de');

const FUND = exampleFund();
const AMOUNTS = flowAmounts(FUND, EXAMPLE_FUND);
const GROSS = FUND.summary.grossMoic;
const NET = FUND.summary.netTvpi;
const money = (v: number) => fmtMoney(v);

const nodeName = (id: NodeId) => t(`node.${id}` as const);
const flowName = (id: FlowId) => t(`flow.${id}` as const);

/** Caption under the amount of each flow (with numbers from the core). */
function amountCaption(id: FlowId): string {
  switch (id) {
    case 'abruf':
      return t('flow.abruf.amount', { years: fmtYears(EXAMPLE_FUND.life) });
    case 'exit':
      return t('flow.exit.amount', { multiple: fmtMultiple(GROSS) });
    case 'ausschuettung':
      return t('flow.ausschuettung.amount', { multiple: fmtMultiple(NET) });
    default:
      return t(`flow.${id}.amount` as const);
  }
}

/** «Was du siehst» for one step. */
function stepSentence(id: FlowId): string {
  switch (id) {
    case 'abruf':
      return t('wys.abruf', { amount: money(AMOUNTS.abruf) });
    case 'investition':
      return t('wys.investition', {
        called: money(AMOUNTS.abruf),
        invested: money(AMOUNTS.investition),
      });
    case 'fee':
      return t('wys.fee', { amount: money(AMOUNTS.fee) });
    case 'exit':
      return t('wys.exit', { multiple: fmtMultiple(GROSS) });
    case 'ausschuettung':
      return t('wys.ausschuettung', {
        amount: money(AMOUNTS.ausschuettung),
        multiple: fmtMultiple(NET),
      });
    case 'carry':
      return t('wys.carry', { amount: money(AMOUNTS.carry) });
    default:
      return t('wys.zusage');
  }
}

function roleEarns(id: NodeId): string {
  switch (id) {
    case 'lps':
      return t('role.lps.earns', { tvpi: fmtMultiple(NET) });
    case 'gp':
      return t('role.gp.earns', {
        carry: fmtPct(EXAMPLE_FUND.carry, 0),
        hurdle: fmtPct(EXAMPLE_FUND.hurdle, 0),
      });
    case 'manco':
      return t('role.manco.earns', {
        ip: fmtPct(EXAMPLE_FUND.feeIp, 0),
        post: fmtPct(EXAMPLE_FUND.feePost, 1),
      });
    case 'portfolio':
      return t('role.portfolio.earns', { gross: fmtMultiple(GROSS) });
    default:
      return t('role.fonds.earns');
  }
}

/** Small glyph per node (decorative). */
function NodeGlyph({ id }: { id: NodeId }): JSX.Element {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 22 22',
    'aria-hidden': 'true' as const,
    class: 'sf-glyph',
  };
  switch (id) {
    case 'lps':
      return (
        <svg {...common}>
          <circle cx="6" cy="8" r="3" />
          <circle cx="16" cy="8" r="3" />
          <circle cx="11" cy="6" r="3" />
          <path d="M1.5 18c.6-3.2 2.5-5 4.5-5M20.5 18c-.6-3.2-2.5-5-4.5-5M5.5 19c.8-3.8 3-6 5.5-6s4.7 2.2 5.5 6" />
        </svg>
      );
    case 'gp':
      return (
        <svg {...common}>
          <circle cx="11" cy="7" r="3.5" />
          <path d="M4 19c1-4 3.8-6.5 7-6.5s6 2.5 7 6.5" />
          <path d="M11 12.5v3" />
        </svg>
      );
    case 'fonds':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="16" height="13" rx="3" />
          <path d="M3 9.5h16M8 5V3.5h6V5" />
        </svg>
      );
    case 'manco':
      return (
        <svg {...common}>
          <rect x="4" y="3" width="14" height="16" rx="2" />
          <path d="M8 7h2M12 7h2M8 11h2M12 11h2M10 19v-3h2v3" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="2" y="9" width="5" height="9" rx="1" />
          <rect x="8.5" y="5" width="5" height="13" rx="1" />
          <rect x="15" y="11" width="5" height="7" rx="1" />
        </svg>
      );
  }
}

const KIND_SWATCH: Record<FlowKind, string> = {
  commit: 'k-commit',
  call: 'k-call',
  dist: 'k-dist',
  fee: 'k-fee',
  carry: 'k-carry',
};

function Swatch({ kind }: { kind: FlowKind }): JSX.Element {
  return (
    <svg
      class={`sf-swatch ${KIND_SWATCH[kind]}`}
      width="26"
      height="10"
      viewBox="0 0 26 10"
      aria-hidden="true"
    >
      <line x1="1" y1="5" x2="25" y2="5" />
      {kind === 'carry' && <line class="sf-swatch-inner" x1="1" y1="5" x2="25" y2="5" />}
    </svg>
  );
}

export interface StructureLabProps {
  fullPage?: boolean;
  /** Initial view: a flow id (e.g. "abruf") or "alle". */
  tab?: string;
}

export default function StructureLab({ fullPage, tab }: StructureLabProps): JSX.Element {
  const [step, setStep] = useState(() =>
    Math.max(
      0,
      FLOW_STEPS.findIndex((f) => f.id === tab),
    ),
  );
  const [all, setAll] = useState(tab === 'alle');
  const [role, setRole] = useState<NodeId | null>(null);
  const [run, setRun] = useState(0);
  const rm = usePrefersReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(boxRef, 968);

  const layout = useMemo(() => schemaLayout(width), [width]);
  const geos = useMemo(() => allFlowGeometry(layout, AMOUNTS), [layout]);
  const states = flowStates(step, all);
  const touched = activeNodes(step, all);
  // a single step: the arrow carries its amount (Pfeildicke = Betrag); «Alle» stays short
  const pillTexts: Partial<Record<FlowId, string>> = {};
  for (const f of FLOW_STEPS) {
    if (states[f.id] !== 'active') continue;
    pillTexts[f.id] = all
      ? t(`flow.${f.id}.pill` as const)
      : t('sf.pillAmount', { pill: t(`flow.${f.id}.pill` as const), amount: money(AMOUNTS[f.id]) });
  }
  const pills = useMemo(
    () => placeLabels(layout, geos, pillTexts),
    // the texts only change with step/all
    [layout, geos, step, all],
  );

  const flow: FlowDef = FLOW_STEPS[clampStep(step)]!;

  const go = (next: number) => {
    setAll(false);
    setStep(clampStep(next));
    setRun((r) => r + 1);
  };
  const toggleAll = () => {
    setAll((a) => !a);
    setRun((r) => r + 1);
  };
  const onNext = () => {
    if (all) return;
    if (step >= STEP_COUNT - 1) toggleAll();
    else go(step + 1);
  };
  const onPrev = () => {
    if (all) {
      setAll(false);
      setRun((r) => r + 1);
      return;
    }
    go(step - 1);
  };

  const ariaLabel = all
    ? t('sf.chartLabelAll', {
        total: STEP_COUNT,
        zusage: money(AMOUNTS.zusage),
        abruf: money(AMOUNTS.abruf),
        investition: money(AMOUNTS.investition),
        fee: money(AMOUNTS.fee),
        exit: money(AMOUNTS.exit),
        ausschuettung: money(AMOUNTS.ausschuettung),
        carry: money(AMOUNTS.carry),
      })
    : t('sf.chartLabel', {
        n: step + 1,
        total: STEP_COUNT,
        flow: flowName(flow.id),
        from: nodeName(flow.from),
        to: nodeName(flow.to),
        amount: money(AMOUNTS[flow.id]),
      });

  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
  const staticSegs = STATIC_LINKS.map((l) => linkSegment(layout, l.from, l.to));

  const stepper = (
    <div class="sf-stepbar">
      <ol class="sf-stepper" aria-label={t('sf.steps')}>
        {FLOW_STEPS.map((f, i) => (
          <li key={f.id} class={`sf-stepitem ${states[f.id] === 'hidden' ? '' : 'is-on'}`}>
            <button
              type="button"
              class={`sf-step ${KIND_SWATCH[f.kind]}`}
              aria-pressed={!all && i === step}
              data-step={f.id}
              onClick={() => go(i)}
            >
              <span class="sf-step-n" aria-hidden="true">
                {i + 1}
              </span>
              <span class="sf-step-label">{t(`flow.${f.id}.pill` as const)}</span>
            </button>
          </li>
        ))}
      </ol>
      <button type="button" class="lab-chip sf-all" aria-pressed={all} onClick={toggleAll}>
        {t('sf.all')}
      </button>
    </div>
  );

  const diagram = (
    <div class="sf-diagram" role="group" aria-label={t('sf.diagram')}>
      <svg
        class="sf-svg"
        viewBox={`0 0 ${layout.w.toFixed(1)} ${layout.h.toFixed(1)}`}
        role="img"
        aria-label={ariaLabel}
      >
        {staticSegs.map(([a, b], i) => {
          const mx = (a.x + b.x) / 2 + 9;
          const my = (a.y + b.y) / 2;
          // phones: the label runs along the line, so it stays inside the stage
          const vertical = layout.mode === 'narrow';
          return (
            <g key={`s${i}`} class="sf-static">
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
              <text
                x={mx}
                y={my}
                class="sf-static-label"
                dominant-baseline="middle"
                text-anchor={vertical ? 'middle' : 'start'}
                transform={vertical ? `rotate(90 ${mx} ${my})` : undefined}
              >
                {t('sf.static')}
              </text>
            </g>
          );
        })}
        {geos.map((g) => {
          const st = states[g.id];
          const active = st === 'active';
          return (
            <g
              key={active ? `${g.id}-${run}` : g.id}
              class={`sf-flow ${KIND_SWATCH[g.kind]} s-${st}`}
              data-flow={g.id}
            >
              <path
                class="sf-line"
                d={g.d}
                stroke-width={st === 'hidden' ? 1.5 : g.width}
                pathLength={active && g.kind !== 'commit' ? 1 : undefined}
              />
              {g.kind === 'carry' && st !== 'hidden' && (
                <path
                  class="sf-line-inner"
                  d={g.d}
                  stroke-width={g.width * 0.36}
                  pathLength={active ? 1 : undefined}
                />
              )}
              {active && !rm && g.kind !== 'commit' && (
                <path class="sf-dots" d={g.d} stroke-width={Math.max(2.4, g.width * 0.42)} />
              )}
              {st !== 'hidden' && <polygon class="sf-head" points={g.head} />}
            </g>
          );
        })}
        {pills.map((p) => {
          const f = FLOW_STEPS.find((x) => x.id === p.id)!;
          return (
            <g key={`p-${p.id}-${run}`} class={`sf-pill ${KIND_SWATCH[f.kind]}`}>
              <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.h / 2} />
              <text x={p.cx} y={p.cy} text-anchor="middle" dominant-baseline="central">
                {pillTexts[p.id]}
              </text>
            </g>
          );
        })}
      </svg>
      {NODE_IDS.map((id) => {
        const r = layout.nodes[id];
        return (
          <button
            key={id}
            type="button"
            class={`sf-node n-${id} ${touched.has(id) ? 'is-touched' : ''}`}
            data-node={id}
            aria-pressed={role === id}
            style={{
              left: pct(r.x, layout.w),
              top: pct(r.y, layout.h),
              width: pct(r.w, layout.w),
              height: pct(r.h, layout.h),
            }}
            onClick={() => setRole((cur) => (cur === id ? null : id))}
          >
            <NodeGlyph id={id} />
            <span class="sf-node-text">
              <span class="sf-node-title">{nodeName(id)}</span>
              <span class="sf-node-sub">{t(`node.${id}.sub` as const)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );

  const legend = (
    <ul class="sf-legend" aria-label={t('sf.legend')}>
      {(['call', 'dist', 'fee', 'carry', 'commit'] as const).map((k) => (
        <li key={k}>
          <Swatch kind={k} />
          {t(`sf.legend.${k}` as const)}
        </li>
      ))}
      <li class="sf-legend-note">{t('sf.thickness')}</li>
    </ul>
  );

  const net = AMOUNTS.ausschuettung - AMOUNTS.abruf;
  const stepCard = all ? (
    <section class="sf-card sf-stepcard" aria-live="polite" data-card="step">
      <p class="sf-card-eyebrow">{t('sf.allEyebrow')}</p>
      <h3 class="sf-card-title">{t('sf.allTitle')}</h3>
      <p class="sf-card-text">{t('sf.sum.lead')}</p>
      <dl class="sf-sum">
        <div class="k-call">
          <dt>{t('sf.sum.paid')}</dt>
          <dd>
            <Ticker value={-AMOUNTS.abruf} format={(v) => fmtMoney(v, 'USD', 0, true)} />
          </dd>
        </div>
        <div class="k-dist">
          <dt>{t('sf.sum.dist')}</dt>
          <dd>
            <Ticker value={AMOUNTS.ausschuettung} format={(v) => fmtMoney(v, 'USD', 0, true)} />
          </dd>
        </div>
        <div class="k-net">
          <dt>{t('sf.sum.net')}</dt>
          <dd>
            <Ticker value={net} format={(v) => fmtMoney(v, 'USD', 0, true)} />
          </dd>
        </div>
      </dl>
      <div class="sf-nav">
        <button type="button" class="sf-navbtn" onClick={onPrev}>
          <span aria-hidden="true">←</span> {t('sf.prev')}
        </button>
        <button type="button" class="sf-navbtn" disabled onClick={onNext}>
          {t('sf.next')} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  ) : (
    <section class="sf-card sf-stepcard" aria-live="polite" data-card="step">
      <p class="sf-card-eyebrow">{t('sf.stepOf', { n: step + 1, total: STEP_COUNT })}</p>
      <h3 class="sf-card-title">
        <Swatch kind={flow.kind} />
        {flowName(flow.id)}
      </h3>
      <p class="sf-route">{t('sf.route', { from: nodeName(flow.from), to: nodeName(flow.to) })}</p>
      <p class="sf-card-text">{t(`flow.${flow.id}.text` as const)}</p>
      <div class={`sf-amount ${KIND_SWATCH[flow.kind]}`} data-kpi="amount">
        <span class="sf-amount-label">{t('sf.inExample')}</span>
        <strong class="sf-amount-value">
          <Ticker value={AMOUNTS[flow.id]} format={money} />
        </strong>
        <span class="sf-amount-sub">{amountCaption(flow.id)}</span>
      </div>
      <div class="sf-nav">
        <button type="button" class="sf-navbtn" disabled={step === 0} onClick={onPrev}>
          <span aria-hidden="true">←</span> {t('sf.prev')}
        </button>
        <button type="button" class="sf-navbtn is-next" onClick={onNext}>
          {step >= STEP_COUNT - 1 ? t('sf.all') : t('sf.next')} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );

  const roleCard = (
    <section class="sf-card sf-rolecard" aria-live="polite" data-card="role">
      {role ? (
        <>
          <div class="sf-role-head">
            <p class="sf-card-eyebrow">{t('role.eyebrow')}</p>
            <button
              type="button"
              class="sf-close"
              aria-label={t('role.close')}
              onClick={() => setRole(null)}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 3L11 11M11 3L3 11" />
              </svg>
            </button>
          </div>
          <h3 class="sf-card-title">
            <NodeGlyph id={role} />
            {t(`role.${role}.name` as const)}
          </h3>
          <dl class="sf-role">
            <div>
              <dt>{t('role.who')}</dt>
              <dd>{t(`role.${role}.who` as const)}</dd>
            </div>
            <div>
              <dt>{t('role.does')}</dt>
              <dd>{t(`role.${role}.does` as const)}</dd>
            </div>
            <div class="is-earns">
              <dt>{t('role.earns')}</dt>
              <dd>{roleEarns(role)}</dd>
            </div>
          </dl>
        </>
      ) : (
        <>
          <p class="sf-card-eyebrow">{t('role.eyebrow')}</p>
          <p class="sf-role-hint">{t('role.hint')}</p>
          <div class="sf-role-chips">
            {NODE_IDS.map((id) => (
              <button key={id} type="button" class="lab-chip" onClick={() => setRole(id)}>
                {nodeName(id)}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );

  const whatYouSee = all ? (
    <>
      <p>{t('wys.all', { gross: fmtMultiple(GROSS), net: fmtMultiple(NET) })}</p>
      <p>{t('wys.colors')}</p>
    </>
  ) : (
    <>
      <p>{stepSentence(flow.id)}</p>
      <p>{t('wys.colors')}</p>
    </>
  );

  const table = (
    <table class="data-table">
      <caption class="sr-only">{t('table.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('table.step')}</th>
          <th scope="col">{t('table.flow')}</th>
          <th scope="col">{t('table.from')}</th>
          <th scope="col">{t('table.to')}</th>
          <th scope="col">{t('table.amount')}</th>
        </tr>
      </thead>
      <tbody>
        {FLOW_STEPS.map((f, i) => (
          <tr key={f.id}>
            <td>{i + 1}</td>
            <th scope="row" class="txt">
              {flowName(f.id)}
            </th>
            <td class="txt">{nodeName(f.from)}</td>
            <td class="txt">{nodeName(f.to)}</td>
            <td>{money(AMOUNTS[f.id])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const clauses: Array<{
    id:
      | 'laufzeit'
      | 'investitionsperiode'
      | 'fee'
      | 'carry'
      | 'gpCommitment'
      | 'keyPerson'
      | 'noFault'
      | 'sideLetter';
    value?: string;
  }> = [
    { id: 'laufzeit', value: fmtYears(EXAMPLE_FUND.life) },
    { id: 'investitionsperiode', value: fmtYears(EXAMPLE_FUND.investPeriod) },
    {
      id: 'fee',
      value: t('lpa.fee.value', {
        ip: fmtPct(EXAMPLE_FUND.feeIp, 0),
        post: fmtPct(EXAMPLE_FUND.feePost, 1),
      }),
    },
    {
      id: 'carry',
      value: t('lpa.carry.value', {
        carry: fmtPct(EXAMPLE_FUND.carry, 0),
        hurdle: fmtPct(EXAMPLE_FUND.hurdle, 0),
      }),
    },
    { id: 'gpCommitment' },
    { id: 'keyPerson' },
    { id: 'noFault' },
    { id: 'sideLetter' },
  ];

  return (
    <div class="sf-root">
      <LabShell
        id="fondsstruktur"
        family="mechanik"
        title={t('sf.title')}
        eyebrow={t('sf.eyebrow')}
        layout="wide"
        fullPage={fullPage}
        chart={
          <div
            class="sf-chartwrap"
            ref={boxRef}
            data-mode={layout.mode}
            data-compact={width < 560 ? 'true' : width < 800 ? 'labels' : 'false'}
          >
            {stepper}
            {diagram}
            {legend}
          </div>
        }
        kpis={
          <div class="sf-cards">
            {stepCard}
            {roleCard}
          </div>
        }
        whatYouSee={whatYouSee}
        table={table}
      />
      <section class="sf-lpa" aria-labelledby="sf-lpa-title">
        <div class="sf-lpa-head">
          <h3 id="sf-lpa-title" class="sf-lpa-title">
            {t('lpa.title')}
          </h3>
          <p class="sf-lpa-lead">{t('lpa.lead')}</p>
        </div>
        <div class="sf-lpa-grid">
          {clauses.map((c, i) => (
            <details key={c.id} class="disclosure sf-clause" data-clause={c.id}>
              <summary>
                <span class="sf-clause-n" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span class="sf-clause-title">{t(`lpa.${c.id}.title` as const)}</span>
                <span class="sf-clause-value">
                  {c.value ? t('lpa.example', { value: c.value }) : t('lpa.qualitative')}
                </span>
              </summary>
              <div class="disclosure-body">
                <p>{t(`lpa.${c.id}.text` as const)}</p>
              </div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
