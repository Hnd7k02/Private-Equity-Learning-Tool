/**
 * Sector heatmap (§9 Heatmap): houses × six sectors in heat density (Selective, Active, Strong,
 * Core Edge), every cell with its level as text. A click on a column header sorts by that sector
 * (strongest first, again for weakest first); rows glide to their new place with the spring,
 * opaque and staggered, rows moving up lifted above the others (FLIP, none with reduced motion).
 * Hover or keyboard focus on a cell shows its evidence in a card above the cell and highlights
 * row and column (crosshair); a click pins the evidence in a detail row below. Cells use a
 * roving tab stop: Tab enters the grid once, arrow keys, Home and End move between cells. The
 * footer shows per sector how the houses spread over the four levels, plus the Core Edge count.
 */
import { Fragment } from 'preact';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ATLAS, GPS } from '@/data/gp';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import {
  DEFAULT_HEAT_SORT,
  SECTOR_SHORT,
  levelCounts,
  nextHeatSort,
  sortByHeat,
  type HeatSort,
} from '@/lib/atlas/heat';
import { usePrefersReducedMotion } from '@/components/ui/hooks';
import TickerTile from '@/components/atlas/TickerTile';
import { levelScale, levelSr } from '@/lib/atlas/levels';
import { createFlip, springEasing, springMs } from '@/components/atlas/flip';

export interface AtlasHeatmapProps {
  lang?: Lang;
}

function SortIcon({ dir }: { dir: 'asc' | 'desc' | null }) {
  return (
    <svg
      class={`at-heat-sorticon is-${dir ?? 'none'}`}
      width="10"
      height="12"
      viewBox="0 0 10 12"
      aria-hidden="true"
    >
      <path d="M5 1.5L8 5H2z" class="up" />
      <path d="M5 10.5L2 7h6z" class="down" />
    </svg>
  );
}

export default function AtlasHeatmap({ lang = 'de' }: AtlasHeatmapProps) {
  const t = translator(dict, lang);
  const levels = ATLAS.meta.heatLevels;
  const sectors = ATLAS.sectors;
  const [sort, setSort] = useState<HeatSort>(DEFAULT_HEAT_SORT);
  const [open, setOpen] = useState<{ gp: string; s: number } | null>(null);
  const [pos, setPos] = useState({ r: 0, c: 0 });
  const [hot, setHot] = useState<{
    r: number;
    c: number;
    x: number;
    y: number;
    below: boolean;
  } | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const cells = useRef(new Map<string, HTMLButtonElement>());
  // Rows fly opaque, staggered by their new place; rows moving up are lifted above the others.
  const flip = useMemo(
    () =>
      createFlip(springMs(), {
        easing: springEasing(),
        delay: (el) => Math.min(200, Number(el.dataset.rank ?? 0) * 18),
        onMove: (el, _dx, dy) => {
          el.classList.add('is-flying');
          if (dy > 0) el.classList.add('is-rising');
          window.setTimeout(() => el.classList.remove('is-flying', 'is-rising'), springMs() + 240);
        },
      }),
    [],
  );
  const rows = sortByHeat(GPS, sort);
  const orderKey = rows.map((g) => g.id).join(',');

  useLayoutEffect(() => {
    flip.play(bodyRef.current, reduced);
  }, [orderKey]);

  const sortBy = (next: HeatSort) => {
    setHot(null);
    flip.capture(bodyRef.current);
    setSort(next);
  };

  // Evidence card above (or, near the top, below) the hovered or focused cell.
  const peek = (el: HTMLElement, r: number, c: number) => {
    const card = cardRef.current;
    if (!card) return;
    const a = el.getBoundingClientRect();
    const b = card.getBoundingClientRect();
    const below = a.top - b.top < 190;
    setHot({
      r,
      c,
      x: Math.min(Math.max(a.left - b.left + a.width / 2, 160), b.width - 160),
      y: below ? a.bottom - b.top + 8 : a.top - b.top - 8,
      below,
    });
  };

  const sortedText =
    sort.by === 'name'
      ? t('heat.sorted', { key: t('heat.house'), dir: t('heat.az') })
      : t('heat.sorted', {
          key: sectors[sort.index] ?? '',
          dir: sort.dir === 'desc' ? t('heat.desc.dir') : t('heat.asc.dir'),
        });

  const ariaSort = (i: number | 'name'): 'ascending' | 'descending' | 'none' => {
    if (i === 'name') return sort.by === 'name' ? 'ascending' : 'none';
    if (sort.by === 'sector' && sort.index === i) {
      return sort.dir === 'desc' ? 'descending' : 'ascending';
    }
    return 'none';
  };

  const focusCell = (r: number, c: number) => {
    const rr = Math.max(0, Math.min(rows.length - 1, r));
    const cc = Math.max(0, Math.min(sectors.length - 1, c));
    setPos({ r: rr, c: cc });
    cells.current.get(`${rr}-${cc}`)?.focus();
  };

  const onKey = (e: KeyboardEvent, r: number, c: number) => {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [r - 1, c],
      ArrowDown: [r + 1, c],
      ArrowLeft: [r, c - 1],
      ArrowRight: [r, c + 1],
      Home: [r, 0],
      End: [r, sectors.length - 1],
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    focusCell(m[0], m[1]);
  };

  const sortedCol = sort.by === 'sector' ? sort.index : -1;

  return (
    <section
      class="at-heat-card card"
      aria-labelledby="at-heat-title"
      ref={cardRef}
      onMouseLeave={() => setHot(null)}
    >
      <div class="at-heat-top">
        <h2 id="at-heat-title" class="at-h3">
          {t('heat.caption')}
        </h2>
        <div class="at-heat-legend">
          <span class="at-flabel">{t('heat.legend')}</span>
          <ul>
            {levels.map((l, i) => (
              <li key={l}>
                <span class={`at-heat-swatch lv-${i}`} aria-hidden="true">
                  {i}
                </span>
                {l}
              </li>
            ))}
            <li>
              <span class="at-heat-swatch is-ev" aria-hidden="true">
                <span class="at-heat-ev" />
              </span>
              {t('heat.evLegend')}
            </li>
          </ul>
        </div>
      </div>
      <p class="at-heat-scale">{levelScale(lang)}</p>
      <p class="at-heat-status" role="status" aria-live="polite">
        {sortedText}
      </p>
      <div class="at-heat-frame">
        <table class="at-heat">
          <caption class="sr-only">{t('heat.caption')}</caption>
          <thead>
            <tr>
              <th scope="col" class="at-heat-hhouse" aria-sort={ariaSort('name')}>
                <button
                  type="button"
                  class="at-heat-sort"
                  onClick={() => sortBy(DEFAULT_HEAT_SORT)}
                >
                  <span class="at-heat-hlabel">{t('heat.house')}</span>
                  <span class="sr-only">{t('heat.sortHint')}</span>
                  <SortIcon dir={sort.by === 'name' ? 'asc' : null} />
                </button>
              </th>
              {sectors.map((s, i) => (
                <th
                  key={s}
                  scope="col"
                  aria-sort={ariaSort(i)}
                  class={`${sortedCol === i ? 'is-sorted' : ''}${hot?.c === i ? ' is-cross' : ''}`}
                >
                  <button
                    type="button"
                    class="at-heat-sort"
                    onClick={() => sortBy(nextHeatSort(sort, i))}
                  >
                    <span class="at-heat-sec-long">{s}</span>
                    <span class="at-heat-sec-short" aria-hidden="true">
                      {SECTOR_SHORT[i]}
                    </span>
                    <span class="sr-only">{t('heat.sortHint')}</span>
                    <SortIcon dir={sortedCol === i && sort.by === 'sector' ? sort.dir : null} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {rows.map((g, r) => {
              const isOpen = open?.gp === g.id;
              const detailId = `at-heat-detail-${g.id}`;
              const cur = isOpen ? g.heat[open.s] : undefined;
              return (
                <Fragment key={g.id}>
                  <tr
                    data-flip={g.id}
                    data-rank={r}
                    class={`${isOpen ? 'is-open' : ''}${hot?.r === r ? ' is-cross' : ''}`}
                  >
                    <th scope="row">
                      <a class="at-heat-house" href={atlasPath(g.id, lang)}>
                        <TickerTile g={g} size="sm" />
                        <span class="at-heat-name">{g.name}</span>
                      </a>
                    </th>
                    {g.heat.map((h, c) => {
                      const on = isOpen && open.s === c;
                      return (
                        <td key={c} class={sortedCol === c ? 'is-sorted' : ''}>
                          <button
                            type="button"
                            ref={(el) => {
                              if (el) cells.current.set(`${r}-${c}`, el);
                            }}
                            class={`at-heat-cell lv-${h.level}${on ? ' is-on' : ''}`}
                            tabIndex={pos.r === r && pos.c === c ? 0 : -1}
                            aria-expanded={on}
                            aria-controls={on ? detailId : undefined}
                            onClick={() => {
                              setPos({ r, c });
                              setOpen(on ? null : { gp: g.id, s: c });
                            }}
                            onKeyDown={(e) => onKey(e, r, c)}
                            onFocus={(e) => {
                              setPos({ r, c });
                              const el = e.currentTarget as HTMLElement;
                              // keyboard only: a tap pins the evidence below instead
                              if (el.matches(':focus-visible')) peek(el, r, c);
                            }}
                            onBlur={() => setHot(null)}
                            onPointerEnter={(e) => {
                              if (e.pointerType !== 'touch')
                                peek(e.currentTarget as HTMLElement, r, c);
                            }}
                          >
                            <span class="sr-only">
                              {t('heat.cellName', { name: g.name, sector: sectors[c] ?? '' })}
                            </span>
                            <span class="at-heat-num" aria-hidden="true">
                              {h.level}
                            </span>
                            <span class="at-heat-lbl">{levels[h.level]}</span>
                            <span class="sr-only">{levelSr(h.level, lang)}</span>
                            {h.evidence.trim() !== '' && <span class="at-heat-ev" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                  {isOpen && cur && (
                    <tr class="at-heat-detail" id={detailId} data-flip={`d-${g.id}`}>
                      <td colSpan={sectors.length + 1}>
                        <div class="at-heat-detail-box" role="status" aria-live="polite">
                          <p class="at-heat-detail-head">
                            <b>{g.name}</b>
                            <span>{sectors[open.s]}</span>
                            <span class={`at-heat-chip lv-${cur.level}`}>{levels[cur.level]}</span>
                            <span class="at-dna-panel-de">{t(`level.${cur.level}`)}</span>
                          </p>
                          <p class="at-heat-detail-text">
                            {cur.evidence.trim() ? (
                              <>
                                <span class="at-dna-panel-label">{t('dna.evidence')}: </span>
                                {cur.evidence}
                              </>
                            ) : (
                              t('dna.noEvidence')
                            )}
                          </p>
                          <p class="at-heat-detail-actions">
                            <a href={atlasPath(g.id, lang)}>
                              {t('quiz.profile', { name: g.name })}
                            </a>
                            <button
                              type="button"
                              class="btn btn-light at-heat-close"
                              onClick={() => {
                                setOpen(null);
                                cells.current.get(`${r}-${open.s}`)?.focus();
                              }}
                            >
                              {t('heat.close')}
                            </button>
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" class="at-heat-foot-label">
                {levels[3]}
              </th>
              {sectors.map((s, i) => {
                const counts = levelCounts(GPS, i);
                return (
                  <td key={s} class={sortedCol === i ? 'is-sorted' : ''}>
                    <span class="at-heat-dist" aria-hidden="true">
                      {counts.map((c, lv) =>
                        c > 0 ? <span key={lv} class={`lv-${lv}`} style={`flex:${c}`} /> : null,
                      )}
                    </span>
                    {counts[3]}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
      <p class="at-heat-hint">{t('heat.keys')}</p>
      {hot &&
        (() => {
          const g = rows[hot.r];
          const h = g?.heat[hot.c];
          if (!g || !h) return null;
          return (
            <div
              key={`${g.id}-${hot.c}`}
              class={`at-heat-pop${hot.below ? ' is-below' : ''}`}
              style={`left:${hot.x}px;top:${hot.y}px`}
              aria-hidden="true"
            >
              <p class="at-heat-pop-head">
                <TickerTile g={g} size="sm" />
                <b>{g.name}</b>
                <span>{sectors[hot.c]}</span>
              </p>
              <p class="at-heat-pop-level">
                <span class={`at-heat-chip lv-${h.level}`}>{levels[h.level]}</span>
                <span>{t(`level.${h.level}`)}</span>
              </p>
              <p class="at-heat-pop-text">
                {h.evidence.trim() ? (
                  <>
                    <b>{t('dna.evidence')}: </b>
                    {h.evidence}
                  </>
                ) : (
                  t('dna.noEvidence')
                )}
              </p>
              <p class="at-heat-pop-hint">{t('heat.pin')}</p>
            </div>
          );
        })()}
    </section>
  );
}
