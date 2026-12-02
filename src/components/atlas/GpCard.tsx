/**
 * Gallery card (§9 Galerie, design C-Start «GP-Karten»): ticker tile or monogram, name, region,
 * ownership and profile chips, AuM with «Stand» and a size ruler against the largest house,
 * the recognition cue with a rule in the ownership colour, the sector DNA bar and a footer with
 * the anchor deals («5 Ankerdeals · 2007–2023») and the way into the profile. The name is the
 * only link; it stretches over the whole card.
 */
import type { Gp } from '@/data/gp/types';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { aumText, asOfText, metricText } from '@/lib/atlas/aum';
import { dealYear } from '@/lib/atlas/deals';
import TickerTile from './TickerTile';
import DnaBar from './DnaBar';

export interface GpCardProps {
  g: Gp;
  lang?: Lang;
  /** Heading level of the name (default 3). */
  level?: 2 | 3;
  /** Size against the largest house (0–1) and rank among the houses with a number. */
  size?: { share: number; rank: number; of: number } | null;
}

/** «5 Ankerdeals · 2007–2023»: count and year span of the anchor deals. */
export function dealSpanText(g: Pick<Gp, 'deals'>): {
  n: number;
  from: number | null;
  to: number | null;
} {
  const years = g.deals.map(dealYear).filter((y): y is number => y !== null);
  return {
    n: g.deals.length,
    from: years.length ? Math.min(...years) : null,
    to: years.length ? Math.max(...years) : null,
  };
}

export default function GpCard({ g, lang = 'de', level = 3, size }: GpCardProps) {
  const t = translator(dict, lang);
  const H = level === 2 ? 'h2' : 'h3';
  const own = g.listing ? 'is-listed' : 'is-private';
  const span = dealSpanText(g);
  const years =
    span.from === null
      ? ''
      : span.from === span.to
        ? ` · ${span.from}`
        : ` · ${span.from}–${span.to}`;
  return (
    <article class={`at-card ${own}`} data-gp={g.id}>
      <div class="at-card-top">
        <TickerTile g={g} />
        <div class="at-card-head">
          <H class="at-card-name">
            <a class="at-card-link" href={atlasPath(g.id, lang)}>
              {g.name}
            </a>
          </H>
          <p class="at-card-region">
            {g.regionLabel} · {t('card.founded', { year: g.founded })}
          </p>
        </div>
      </div>
      <p class="at-card-chips">
        <span class={`at-own ${own}`}>{g.listing ? t('card.listed') : t('card.private')}</span>
        <span class="at-card-tag">{g.segment}</span>
        {!g.fullProfile && <span class="at-card-short">{t('card.short')}</span>}
      </p>
      <div class="at-card-aum">
        <p class="at-card-aum-line">
          <span class="at-card-aum-value">{aumText(g.aum, lang)}</span>
          <span class="at-card-aum-meta">
            {metricText(g.aum)} · {t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })}
          </span>
        </p>
        {size ? (
          <>
            <span class="at-card-ruler" aria-hidden="true">
              <span style={`width:${(size.share * 100).toFixed(1)}%`} />
            </span>
            <span class="at-card-rank">{t('card.rank', { rank: size.rank, of: size.of })}</span>
          </>
        ) : (
          <>
            <span class="at-card-ruler is-missing" aria-hidden="true" />
            <span class="at-card-rank">{t('matrix.noAum')}</span>
          </>
        )}
      </div>
      <p class="at-card-cue">{g.cue}</p>
      <div class="at-card-foot">
        <DnaBar g={g} lang={lang} />
        <p class="at-card-deals">
          <span>
            {span.n === 1 ? t('card.deal') : t('card.deals', { n: span.n })}
            {years}
          </span>
          <span class="at-card-go" aria-hidden="true">
            {t('card.open')}
            <svg width="14" height="14" viewBox="0 0 14 14">
              <path d="M2.5 7h8.5M7.5 3.5 11 7l-3.5 3.5" />
            </svg>
          </span>
        </p>
      </div>
    </article>
  );
}
