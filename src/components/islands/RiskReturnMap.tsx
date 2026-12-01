/**
 * Risiko-Rendite-Karte (lab «risiko-rendite», docs/MASTER_PROMPT.md §8.9): fourteen strategies as
 * fields on two qualitative axes (illiquidity / duration and return target). Fields are real
 * buttons over an SVG with zones, axes and the Core → Opportunistic bands of infrastructure and
 * real estate. Filter chips by family; tapping a field opens its profile with level meters and
 * links into the GP atlas and the modules. No numbers: the placement is an own assessment.
 */
import type { JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import { LabShell } from '@/components/lab/LabShell';
import { useElementWidth } from '@/components/ui/hooks';
import { getModule } from '@/data/modules';
import { riskreturn as dict } from '@/i18n/dict/riskreturn';
import { atlasPath, modulePath } from '@/i18n/routes';
import { translator } from '@/i18n/types';
import {
  FAMILIES,
  STRATEGIES,
  compactLabels,
  getStrategy,
  levelIndex,
  mapLayout,
  selectionAfterFilter,
  zoneOf,
  type FamilyId,
  type Level,
  type StrategyId,
} from '@/lib/labs/riskreturn';
import '@/styles/labs/risiko-rendite.css';

const t = translator(dict, 'de');

type Filter = FamilyId | 'all';

const famName = (f: FamilyId) => t(`rr.fam.${f}` as const);
const famShort = (f: FamilyId) => t(`rr.famShort.${f}` as const);
const levelName = (l: Level) => t(`rr.level.${l}` as const);
const fullName = (id: StrategyId) => t(`rr.full.${id}` as const);

function fieldName(id: StrategyId, compact: boolean): string {
  if (compact && (id === 'infra-opp' || id === 're-opp')) return t(`rr.short.${id}` as const);
  return t(`rr.name.${id}` as const);
}

function isFamily(x: string | undefined): x is FamilyId {
  return !!x && (FAMILIES as readonly string[]).includes(x);
}
function isStrategy(x: string | undefined): x is StrategyId {
  return !!x && STRATEGIES.some((s) => s.id === x);
}

/** Five small segments, filled up to the level (qualitative, no numbers). */
function LevelMeter({ level }: { level: Level }): JSX.Element {
  const n = levelIndex(level);
  return (
    <svg class="rr-meter" width="54" height="10" viewBox="0 0 54 10" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={i * 11}
          y={i < n ? 0 : 3}
          width="9"
          height={i < n ? 10 : 4}
          rx="2"
          class={i < n ? 'is-on' : ''}
        />
      ))}
    </svg>
  );
}

function Arrow(): JSX.Element {
  return (
    <svg class="rr-arrow" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 7H12M8 3L12 7L8 11" />
    </svg>
  );
}

export interface RiskReturnMapProps {
  fullPage?: boolean;
  /** Initial family filter or strategy id. */
  tab?: string;
  /** GP atlas names by id (from src/data/gp, passed by the figure wrapper). */
  gpNames?: Record<string, string>;
}

export default function RiskReturnMap({
  fullPage,
  tab,
  gpNames = {},
}: RiskReturnMapProps): JSX.Element {
  const [filter, setFilter] = useState<Filter>(isFamily(tab) ? tab : 'all');
  const [selected, setSelected] = useState<StrategyId>(
    isStrategy(tab) ? tab : isFamily(tab) ? selectionAfterFilter('buyout', tab) : 'buyout',
  );
  const [pop, setPop] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref, 968);
  const layout = useMemo(() => mapLayout(width), [width]);
  const compact = compactLabels(width);
  const sel = getStrategy(selected);
  const selBox = layout.fields.find((f) => f.id === selected)!;

  const choose = (id: StrategyId) => {
    setSelected(id);
    setPop((p) => p + 1);
  };
  const changeFilter = (f: Filter) => {
    setFilter(f);
    setSelected((cur) => selectionAfterFilter(cur, f));
  };

  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
  const { plot } = layout;
  const bottom = plot.y + plot.h;
  const zoneX = zoneOf(selBox.ux);
  const zoneY = zoneOf(selBox.uy);
  const zoneKeys = ['low', 'mid', 'high'] as const;

  const ariaLabel = t('rr.chartLabel', {
    n: STRATEGIES.length,
    name: fullName(selected),
    illiq: levelName(sel.illiq),
    ret: levelName(sel.ret),
  });

  const filters = (
    <div class="lab-chips rr-filters" role="group" aria-label={t('rr.filter')}>
      <button
        type="button"
        class="lab-chip"
        aria-pressed={filter === 'all'}
        onClick={() => changeFilter('all')}
      >
        {t('rr.filter.all')}
      </button>
      {FAMILIES.map((f) => (
        <button
          key={f}
          type="button"
          class={`lab-chip rr-chip fam-${f}`}
          aria-pressed={filter === f}
          data-family-filter={f}
          onClick={() => changeFilter(f)}
        >
          <span class="rr-dot" aria-hidden="true" />
          {famName(f)}
        </button>
      ))}
    </div>
  );

  const map = (
    <div class="rr-wrap" ref={ref} data-mode={layout.mode} data-filter={filter}>
      <div class="rr-map" role="group" aria-label={t('rr.map')}>
        <svg
          class="rr-svg"
          viewBox={`0 0 ${layout.w.toFixed(1)} ${layout.h.toFixed(1)}`}
          role="img"
          aria-label={ariaLabel}
        >
          {/* zones */}
          {layout.xThirds.map((x, i) => (
            <line key={`vx${i}`} class="rr-third" x1={x} y1={plot.y} x2={x} y2={bottom} />
          ))}
          {layout.yThirds.map((y, i) => (
            <line key={`hy${i}`} class="rr-third" x1={plot.x} y1={y} x2={plot.x + plot.w} y2={y} />
          ))}
          {/* empty corner */}
          <rect
            class="rr-empty-box"
            x={layout.empty.x}
            y={layout.empty.y}
            width={layout.empty.w}
            height={layout.empty.h}
            rx="14"
          />
          {/* bands Core → Opportunistic */}
          {(['re', 'infra'] as const).map((fam) => {
            const b = layout.bands[fam];
            const h = layout.fields.find((f) => f.family === fam)!.h;
            const dim = filter !== 'all' && filter !== fam;
            return (
              <g key={fam} class={`rr-band fam-${fam} ${dim ? 'is-dim' : ''}`}>
                <path class="rr-band-ribbon" d={b.d} stroke-width={h * 0.9} />
                <path class="rr-band-line" d={b.d} />
              </g>
            );
          })}
          {/* crosshair to the axes */}
          <g class="rr-cross">
            <line x1={selBox.cx} y1={selBox.y + selBox.h} x2={selBox.cx} y2={bottom} />
            <line x1={plot.x} y1={selBox.cy} x2={selBox.x} y2={selBox.cy} />
            <circle cx={selBox.cx} cy={bottom} r="3.5" />
            <circle cx={plot.x} cy={selBox.cy} r="3.5" />
          </g>
          {/* axes */}
          <line class="rr-axis" x1={plot.x} y1={bottom} x2={plot.x + plot.w} y2={bottom} />
          <line class="rr-axis" x1={plot.x} y1={bottom} x2={plot.x} y2={plot.y} />
          <path
            class="rr-axis-head"
            d={`M${plot.x + plot.w - 7},${bottom - 4}L${plot.x + plot.w},${bottom}L${plot.x + plot.w - 7},${bottom + 4}`}
          />
          <path
            class="rr-axis-head"
            d={`M${plot.x - 4},${plot.y + 7}L${plot.x},${plot.y}L${plot.x + 4},${plot.y + 7}`}
          />
          {layout.xZones.map((x, i) => (
            <text
              key={`zx${i}`}
              class={`rr-zone ${i === zoneX ? 'is-on' : ''}`}
              x={x}
              y={bottom + 17}
              text-anchor="middle"
            >
              {t(`rr.zone.${zoneKeys[i]!}` as const)}
            </text>
          ))}
          {layout.yZones.map((y, i) => (
            <text
              key={`zy${i}`}
              class={`rr-zone ${i === zoneY ? 'is-on' : ''}`}
              x={plot.x - 12}
              y={y}
              text-anchor="middle"
              transform={`rotate(-90 ${plot.x - 12} ${y})`}
            >
              {t(`rr.zone.${zoneKeys[i]!}` as const)}
            </text>
          ))}
          <text class="rr-axis-title" x={plot.x + plot.w} y={bottom + 36} text-anchor="end">
            {`${t('rr.axis.x')} →`}
          </text>
          <text class="rr-axis-title" x={plot.x + 12} y={plot.y + 14}>
            {`${t('rr.axis.y')} ↑`}
          </text>
        </svg>
        <p
          class="rr-empty"
          style={{
            left: pct(layout.empty.x, layout.w),
            top: pct(layout.empty.y, layout.h),
            width: pct(layout.empty.w, layout.w),
            height: pct(layout.empty.h, layout.h),
          }}
        >
          <span>{t('rr.empty')}</span>
        </p>
        {layout.fields.map((f) => {
          const off = filter !== 'all' && f.family !== filter;
          const on = f.id === selected;
          return (
            <button
              key={f.id}
              type="button"
              class={`rr-field fam-${f.family} ${on ? 'is-on' : ''}`}
              data-strategy={f.id}
              aria-pressed={on}
              disabled={off}
              style={{
                left: pct(f.x, layout.w),
                top: pct(f.y, layout.h),
                width: pct(f.w, layout.w),
                height: pct(f.h, layout.h),
              }}
              onClick={() => choose(f.id)}
            >
              <span class="rr-field-inner" key={on ? `on-${pop}` : 'off'}>
                <span class="rr-fam" aria-hidden="true">
                  {compact ? famShort(f.family) : famName(f.family)}
                </span>
                <span class="sr-only">{famName(f.family)}</span>
                <span class="rr-name">{fieldName(f.id, compact)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const atlasLead =
    sel.id === 'credit-mezz' ? t('rr.card.atlasLeadCredit') : t('rr.card.atlasLead');
  const card = (
    <article class={`rr-card fam-${sel.family}`} aria-live="polite" data-card="strategy">
      <div class="rr-card-main">
        <p class="rr-card-fam">
          <span class="rr-dot" aria-hidden="true" />
          {famName(sel.family)}
        </p>
        <h3 class="rr-card-title">{fullName(sel.id)}</h3>
        <dl class="rr-levels">
          <div>
            <dt>{t('rr.card.illiq')}</dt>
            <dd>
              <LevelMeter level={sel.illiq} />
              {levelName(sel.illiq)}
            </dd>
          </div>
          <div>
            <dt>{t('rr.card.ret')}</dt>
            <dd>
              <LevelMeter level={sel.ret} />
              {levelName(sel.ret)}
            </dd>
          </div>
        </dl>
        <dl class="rr-facts">
          {(['what', 'risks', 'liquidity', 'investors'] as const).map((k) => (
            <div key={k}>
              <dt>{t(`rr.card.${k}` as const)}</dt>
              <dd>{t(`rr.${sel.id}.${k}` as const)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div class="rr-xref">
        <div class="rr-xref-group">
          <p class="rr-xref-title">{t('rr.card.atlas')}</p>
          <p class="rr-xref-lead">{atlasLead}</p>
          <ul class="rr-links">
            {sel.gps.map((id) => (
              <li key={id}>
                <a class="rr-link" href={atlasPath(id)} data-gp={id}>
                  {gpNames[id] ?? id}
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div class="rr-xref-group">
          <p class="rr-xref-title">{t('rr.card.modules')}</p>
          <ul class="rr-links">
            {sel.modules.map((m) => {
              const mod = getModule(m.slug);
              return (
                <li key={`${m.slug}-${m.section}`}>
                  <a class="rr-link is-module" href={modulePath(m.slug, m.section)}>
                    {t('rr.card.module', { n: mod.n, title: mod.title.de })}
                    <Arrow />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <p class="rr-card-note">{t('rr.card.note')}</p>
      </div>
    </article>
  );

  const whatYouSee = (
    <>
      <p>
        {t('rr.wys.pos', {
          name: fullName(sel.id),
          illiq: levelName(sel.illiq),
          ret: levelName(sel.ret),
        })}{' '}
        {t(`rr.wys.${sel.family}` as const)}
      </p>
      <p>{t('rr.wys.rule')}</p>
      {filter !== 'all' && <p>{t('rr.wys.filter', { family: famName(filter) })}</p>}
    </>
  );

  const table = (
    <table class="data-table">
      <caption class="sr-only">{t('rr.table.caption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('rr.table.strategy')}</th>
          <th scope="col">{t('rr.table.family')}</th>
          <th scope="col">{t('rr.table.illiq')}</th>
          <th scope="col">{t('rr.table.ret')}</th>
        </tr>
      </thead>
      <tbody>
        {STRATEGIES.map((s) => (
          <tr key={s.id}>
            <th scope="row">{fullName(s.id)}</th>
            <td>{famName(s.family)}</td>
            <td>{levelName(s.illiq)}</td>
            <td>{levelName(s.ret)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <LabShell
      id="risiko-rendite"
      family="strategien"
      title={t('rr.title')}
      eyebrow={t('rr.eyebrow')}
      layout="wide"
      fullPage={fullPage}
      scenarios={filters}
      chart={map}
      kpis={card}
      whatYouSee={whatYouSee}
      table={table}
    />
  );
}
