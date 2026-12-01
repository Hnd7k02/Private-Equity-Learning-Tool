/**
 * Landkarte der Anlageklassen (module 01, docs/MASTER_PROMPT.md §8.12): a 2 × 2 map, Equity / Debt
 * × Unternehmen / Sachwerte, on a light card. Every cell is a button; the selected cell lights up
 * its row and column header and opens a one-sentence profile with links into the modules.
 * Arrow keys move between the cells.
 */
import { Fragment, type JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { getModule } from '@/data/modules';
import { landkarte as dict } from '@/i18n/dict/landkarte';
import { modulePath } from '@/i18n/routes';
import { translator } from '@/i18n/types';
import {
  ASSET_CELLS,
  gridMove,
  type AssetCellId,
  type Claim,
  type Underlying,
} from '@/lib/labs/landkarte';
import '@/styles/labs/landkarte.css';

const t = translator(dict, 'de');
const NAV_KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'];

const claimName = (c: Claim) => t(c === 'equity' ? 'lk.map.equity' : 'lk.map.debt');
const underName = (u: Underlying) => t(u === 'company' ? 'lk.map.company' : 'lk.map.real');
const cellTitle = (id: AssetCellId) => t(`lk.cell.${id}.title` as const);

/** Glyph: building (company) or bridge (real asset); filled coin stack for debt, slice for equity. */
function CellGlyph({ claim, underlying }: { claim: Claim; underlying: Underlying }): JSX.Element {
  return (
    <svg class="lk-glyph" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      {underlying === 'company' ? (
        <path d="M6 33V13l9-5v25M15 33V8l11 6v19M26 33V18l8 3v12M4 33h32M10 17h1M10 22h1M10 27h1M19 15h2M19 20h2M19 25h2" />
      ) : (
        <path d="M3 30h34M5 30v-6M35 30v-6M5 24c5-9 25-9 30 0M12 30v-8M20 30v-10M28 30v-8M3 24h34" />
      )}
      {claim === 'equity' ? (
        <g class="lk-glyph-badge">
          <circle cx="32" cy="9" r="6" />
          <path d="M32 9V3A6 6 0 0 1 38 9Z" class="is-fill" />
        </g>
      ) : (
        <g class="lk-glyph-badge">
          <rect x="26" y="4" width="12" height="4" rx="2" />
          <rect x="26" y="9" width="12" height="4" rx="2" />
        </g>
      )}
    </svg>
  );
}

function Arrow(): JSX.Element {
  return (
    <svg class="lk-arrow" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 7H12M8 3L12 7L8 11" />
    </svg>
  );
}

export interface AssetClassMapProps {
  /** Initially selected cell. */
  initial?: AssetCellId;
}

export default function AssetClassMap({ initial = 'pe' }: AssetClassMapProps): JSX.Element {
  const [sel, setSel] = useState<AssetCellId>(initial);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const cell = ASSET_CELLS.find((c) => c.id === sel)!;

  const onKey = (i: number, e: KeyboardEvent) => {
    if (!NAV_KEYS.includes(e.key)) return;
    e.preventDefault();
    const next = gridMove(i, e.key);
    setSel(ASSET_CELLS[next]!.id);
    refs.current[next]?.focus();
  };

  return (
    <div class="lk-card lk-map" data-figure="asset-map">
      <header class="lk-head">
        <p class="lk-eyebrow">{t('lk.map.eyebrow')}</p>
        <h3 class="lk-title">{t('lk.map.title')}</h3>
        <p class="lk-hint">{t('lk.map.hint')}</p>
      </header>
      <div class="lk-map-body">
        <div class="lk-grid" role="group" aria-label={t('lk.map.grid')}>
          <span class="lk-corner" aria-hidden="true" />
          {(['company', 'real'] as const).map((u) => (
            <p
              key={u}
              class={`lk-colhead ${cell.underlying === u ? 'is-on' : ''}`}
              aria-hidden="true"
            >
              {underName(u)}
            </p>
          ))}
          {(['equity', 'debt'] as const).map((c) => (
            <Fragment key={c}>
              <p class={`lk-rowhead is-${c} ${cell.claim === c ? 'is-on' : ''}`} aria-hidden="true">
                <span class="lk-rowhead-title">{claimName(c)}</span>
                <span class="lk-rowhead-sub">
                  {t(c === 'equity' ? 'lk.map.equitySub' : 'lk.map.debtSub')}
                </span>
              </p>
              {ASSET_CELLS.filter((x) => x.claim === c).map((x) => {
                const i = ASSET_CELLS.indexOf(x);
                return (
                  <button
                    key={x.id}
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    type="button"
                    class={`lk-cell is-${x.claim} is-${x.underlying}`}
                    data-cell={x.id}
                    aria-pressed={sel === x.id}
                    onClick={() => setSel(x.id)}
                    onKeyDown={(e) => onKey(i, e)}
                  >
                    <CellGlyph claim={x.claim} underlying={x.underlying} />
                    <span class="lk-cell-title">
                      <span class="sr-only">
                        {t('lk.map.cellContext', {
                          claim: claimName(x.claim),
                          underlying: underName(x.underlying),
                        })}
                      </span>
                      {cellTitle(x.id)}
                    </span>
                    <span class="lk-cell-subs">
                      {x.subs.map((s) => t(`lk.sub.${s}` as Parameters<typeof t>[0])).join(' · ')}
                    </span>
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
        <section class="lk-profile" aria-live="polite" data-profile={cell.id}>
          <p class="lk-eyebrow">
            {claimName(cell.claim)} · {underName(cell.underlying)}
          </p>
          <h4 class="lk-profile-title">{cellTitle(cell.id)}</h4>
          <p class="lk-profile-text">{t(`lk.cell.${cell.id}.profile` as const)}</p>
          <ul class="lk-chips">
            {cell.subs.map((s) => (
              <li key={s} class="chip chip-neutral">
                {t(`lk.sub.${s}` as Parameters<typeof t>[0])}
              </li>
            ))}
          </ul>
          <p class="lk-more">{t('lk.map.more')}</p>
          <ul class="lk-links">
            {cell.modules.map((m) => {
              const mod = getModule(m.slug);
              return (
                <li key={`${m.slug}-${m.section}`}>
                  <a class="lk-link" href={modulePath(m.slug, m.section)}>
                    <span>
                      {t('lk.map.module', {
                        n: mod.n,
                        s: m.section,
                        title: mod.sections[Number(m.section) - 1]!.title.de,
                      })}
                    </span>
                    <Arrow />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
