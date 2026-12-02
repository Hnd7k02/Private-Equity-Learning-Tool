/**
 * GP-Atlas gallery (§9 Galerie): one toolbar with sorting (AuM, founding, name) and the filter
 * chips (region, size, profile, ownership), then the house cards, then the AuM size comparison.
 * Cards come first, so the gallery is a gallery; on phones the filter groups fold away behind a
 * «Filter» button while sorting stays in reach. Rendered on the server with all houses, so the
 * page is a complete static list without JavaScript. Filters and sorting move the cards with a
 * FLIP animation (none with reduced motion); the count is announced politely.
 */
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GPS } from '@/data/gp';
import { aumBars } from '@/lib/atlas/aum';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import {
  NO_FILTER,
  SORT_KEYS,
  activeFilterCount,
  applyGallery,
  filterOptions,
  toggleFilter,
  type GalleryFilter,
  type SortKey,
} from '@/lib/atlas/filter';
import { usePrefersReducedMotion } from '@/components/ui/hooks';
import AumChart from '@/components/atlas/AumChart';
import GpCard from '@/components/atlas/GpCard';
import { createFlip } from '@/components/atlas/flip';

export interface AtlasGalleryProps {
  lang?: Lang;
}

type GroupKey = keyof GalleryFilter;

export default function AtlasGallery({ lang = 'de' }: AtlasGalleryProps) {
  const t = translator(dict, lang);
  const [filter, setFilter] = useState<GalleryFilter>(NO_FILTER);
  const [sort, setSort] = useState<SortKey>('aum');
  const [open, setOpen] = useState(false);
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);
  const flip = useMemo(() => createFlip(), []);
  const opts = useMemo(() => filterOptions(GPS), []);
  // Size ruler and rank per card, from the same bars as the size comparison.
  const sizes = useMemo(() => {
    const { bars } = aumBars(GPS);
    return new Map(bars.map((b, i) => [b.id, { share: b.share, rank: i + 1, of: bars.length }]));
  }, []);
  const shown = applyGallery(GPS, filter, sort);
  const active = new Set(shown.map((g) => g.id));
  const orderKey = shown.map((g) => g.id).join(',');

  useLayoutEffect(() => {
    flip.play(listRef.current, reduced);
  }, [orderKey]);

  const change = (fn: () => void) => {
    flip.capture(listRef.current);
    fn();
  };

  const groups: Array<{ key: GroupKey; label: string; values: string[] }> = [
    { key: 'region', label: t('filter.region'), values: opts.region },
    { key: 'segment', label: t('filter.size'), values: opts.segment },
    { key: 'spec', label: t('filter.profile'), values: opts.spec },
    { key: 'listed', label: t('filter.listing'), values: opts.listed },
  ];
  const valueLabel = (key: GroupKey, v: string) =>
    key === 'listed' ? (v === 'listed' ? t('filter.listed') : t('filter.private')) : v;
  const sortLabel: Record<SortKey, string> = {
    aum: t('sort.aum'),
    founded: t('sort.founded'),
    name: t('sort.name'),
  };
  const nActive = activeFilterCount(filter);

  return (
    <div class="at-gallery">
      <section class={`at-filters card${open ? ' is-open' : ''}`} aria-label={t('filter.label')}>
        <div class="at-toolbar">
          <button
            type="button"
            class="at-filter-toggle"
            aria-expanded={open}
            aria-controls="at-filter-groups"
            onClick={() => setOpen(!open)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 4h12M4.5 8h7M7 12h2" />
            </svg>
            {nActive ? t('filter.toggleN', { n: nActive }) : t('filter.toggle')}
          </button>
          <fieldset class="at-fgroup at-fgroup--sort">
            <legend class="at-flabel">{t('sort.label')}</legend>
            <div class="at-seg">
              {SORT_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={sort === k}
                  onClick={() => change(() => setSort(k))}
                >
                  {sortLabel[k]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div class="at-filter-groups" id="at-filter-groups">
          {groups.map((gr) => (
            <fieldset key={gr.key} class="at-fgroup">
              <legend class="at-flabel">{gr.label}</legend>
              <div class="at-chips">
                <button
                  type="button"
                  class="at-chip"
                  aria-pressed={filter[gr.key] === null}
                  onClick={() => change(() => setFilter({ ...filter, [gr.key]: null }))}
                >
                  {t('filter.all')}
                </button>
                {gr.values.map((v) => (
                  <button
                    key={v}
                    type="button"
                    class="at-chip"
                    aria-pressed={filter[gr.key] === v}
                    onClick={() =>
                      change(() =>
                        setFilter(toggleFilter(filter, gr.key, v as GalleryFilter[GroupKey])),
                      )
                    }
                  >
                    {valueLabel(gr.key, v)}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div class="at-filter-status">
          <p class="at-count" role="status" aria-live="polite">
            {t('filter.count', { n: shown.length, total: GPS.length })}
          </p>
          {nActive > 0 && (
            <button
              type="button"
              class="btn btn-light at-reset"
              onClick={() => change(() => setFilter(NO_FILTER))}
            >
              {t('filter.reset')}
            </button>
          )}
        </div>
      </section>

      <h2 class="sr-only">{t('gallery.cards')}</h2>
      {shown.length === 0 ? (
        <p class="at-empty card">{t('filter.empty')}</p>
      ) : (
        <ul class="at-cards" ref={listRef}>
          {shown.map((g) => (
            <li key={g.id} data-flip={g.id}>
              <GpCard g={g} lang={lang} size={sizes.get(g.id) ?? null} />
            </li>
          ))}
        </ul>
      )}

      <AumChart gps={GPS} lang={lang} active={nActive ? active : undefined} />
    </div>
  );
}
