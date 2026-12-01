/**
 * Marktgrösse als Treemap (module 01, docs/MASTER_PROMPT.md §8.12). Squarified layout of
 * MARKET_SEGMENTS (src/data/market.ts, only sourced figures). Tiles are buttons: label and
 * USD bn value, tapping shows the share of the total. Caption with «Stand» and the source ids,
 * linked to the source list on the about page. Without data: a calm «Quelle folgt» state.
 */
import type { JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import { useElementWidth } from '@/components/ui/hooks';
import { MARKET_META, MARKET_SEGMENTS, type MarketMeta, type MarketSegment } from '@/data/market';
import { landkarte as dict } from '@/i18n/dict/landkarte';
import { aboutPath } from '@/i18n/routes';
import { translator } from '@/i18n/types';
import { fmtAsOf, fmtBn, fmtPct } from '@/lib/format';
import { marketModel, squarify, tileText, treemapHeight } from '@/lib/labs/treemap';
import '@/styles/labs/landkarte.css';

const t = translator(dict, 'de');

/** Ghost layout for the empty state: shapes only, no values shown. */
const GHOST = [
  { id: 'a', value: 8 },
  { id: 'b', value: 4 },
  { id: 'c', value: 3 },
  { id: 'd', value: 2 },
  { id: 'e', value: 1.4 },
];

export interface MarketTreemapProps {
  /** Override for tests and previews; defaults to src/data/market.ts. */
  segments?: MarketSegment[];
  meta?: MarketMeta | null;
}

export default function MarketTreemap({
  segments = MARKET_SEGMENTS,
  meta = MARKET_META,
}: MarketTreemapProps): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ref, 900);
  const height = treemapHeight(width);
  const model = useMemo(() => marketModel(segments), [segments]);
  const empty = model.segments.length === 0;
  const [sel, setSel] = useState<string | null>(null);
  const tiles = useMemo(
    () =>
      squarify(empty ? GHOST : model.segments.map((s) => ({ id: s.id, value: s.usdBn })), {
        x: 0,
        y: 0,
        w: width,
        h: height,
      }),
    [model, width, height, empty],
  );
  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
  const byId = new Map(model.segments.map((s) => [s.id, s]));
  const current = sel ? byId.get(sel) : undefined;
  const asOf = meta?.asOf ?? model.dates[0];
  const sources = meta ? [...new Set([meta.sourceId, ...model.sources])] : model.sources;

  return (
    <div class="lk-card lk-tm" data-figure="market-treemap" data-empty={empty ? 'true' : 'false'}>
      <header class="lk-head lk-tm-head">
        <div class="lk-head-text">
          <p class="lk-eyebrow">{t('lk.tm.eyebrow')}</p>
          <h3 class="lk-title">{t('lk.tm.title')}</h3>
          {meta && <p class="lk-hint">{meta.label}</p>}
        </div>
        {!empty && <p class="lk-tm-total">{t('lk.tm.total', { value: fmtBn(model.total) })}</p>}
      </header>
      <div
        class="lk-tm-box"
        ref={ref}
        style={{ aspectRatio: `${width} / ${height}` }}
        role={empty ? undefined : 'group'}
        aria-label={
          empty
            ? undefined
            : t('lk.tm.chartLabel', {
                asOf: asOf ? fmtAsOf(asOf) : '',
                list: model.segments.map((s) => `${s.label} ${fmtBn(s.usdBn)}`).join(', '),
              })
        }
      >
        {tiles.map((tile, i) => {
          const style = {
            left: pct(tile.x, width),
            top: pct(tile.y, height),
            width: pct(tile.w, width),
            height: pct(tile.h, height),
          };
          if (empty) {
            return <span key={tile.id} class="lk-tm-ghost" style={style} aria-hidden="true" />;
          }
          const s = byId.get(tile.id)!;
          const text = tileText(tile, s.label, fmtBn(s.usdBn));
          return (
            <button
              key={tile.id}
              type="button"
              class={`lk-tm-tile tone-${i % 5} ${text.vertical ? 'is-vertical' : ''} ${text.lines === 2 ? 'is-wrap' : ''}`}
              data-segment={s.id}
              style={style}
              aria-pressed={sel === s.id}
              aria-label={
                text.show === 'none'
                  ? t('lk.tm.tile', {
                      label: s.label,
                      value: fmtBn(s.usdBn),
                      share: fmtPct(s.share, 0),
                    })
                  : undefined
              }
              title={`${s.label}: ${fmtBn(s.usdBn)}`}
              onClick={() => setSel((cur) => (cur === s.id ? null : s.id))}
            >
              {text.show !== 'none' && (
                <span class="lk-tm-text">
                  <span class="lk-tm-label">{s.label}</span>
                  {text.show === 'full' ? (
                    <span class="lk-tm-value">{fmtBn(s.usdBn)}</span>
                  ) : (
                    <span class="sr-only">{fmtBn(s.usdBn)}</span>
                  )}
                  <span class="sr-only">{t('lk.tm.tileMore', { share: fmtPct(s.share, 0) })}</span>
                </span>
              )}
            </button>
          );
        })}
        {empty && (
          <div class="lk-tm-empty">
            <p class="lk-tm-empty-title">{t('lk.tm.empty')}</p>
            <p class="lk-tm-empty-text">{t('lk.tm.emptyText')}</p>
          </div>
        )}
      </div>
      {!empty && (
        <>
          <p class="lk-tm-detail" aria-live="polite">
            {current
              ? [
                  `${current.label}: ${fmtBn(current.usdBn)}`,
                  t('lk.tm.share', { share: fmtPct(current.share, 1) }),
                  fmtAsOf(current.asOf),
                  current.note,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : t('lk.tm.hint')}
          </p>
          <p class="lk-tm-caption">
            {t('lk.tm.caption')} {asOf ? fmtAsOf(asOf) : ''} ·{' '}
            {sources.length > 1 ? t('lk.tm.sources') : t('lk.tm.source')}:{' '}
            {sources.map((id, i) => (
              <span key={id}>
                {i > 0 && ', '}
                <a class="lk-src" href={aboutPath('de', `src-${id}`)}>
                  {id}
                </a>
              </span>
            ))}
          </p>
          <details class="disclosure lk-tm-table">
            <summary>{t('lk.tm.table')}</summary>
            <div class="disclosure-body">
              <div
                class="scroll-frame"
                tabIndex={0}
                role="region"
                aria-label={t('lk.tm.tableScroll')}
              >
                <table class="data-table">
                  <caption class="sr-only">{t('lk.tm.tableCaption')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('lk.tm.col.segment')}</th>
                      <th scope="col">{t('lk.tm.col.value')}</th>
                      <th scope="col">{t('lk.tm.col.share')}</th>
                      <th scope="col">{t('lk.tm.col.asOf')}</th>
                      <th scope="col">{t('lk.tm.col.source')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.segments.map((s) => (
                      <tr key={s.id}>
                        <th scope="row">{s.label}</th>
                        <td>{fmtBn(s.usdBn)}</td>
                        <td>{fmtPct(s.share, 1)}</td>
                        <td>{fmtAsOf(s.asOf)}</td>
                        <td>
                          <a href={aboutPath('de', `src-${s.sourceId}`)}>{s.sourceId}</a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
