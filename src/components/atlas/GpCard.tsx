/**
 * Gallery card (§9 Galerie, design C-Start «GP-Karten»): ticker tile or monogram, name, region,
 * AuM with «Stand», recognition cue, sector DNA bar and the listed/partner-owned chip. The name
 * is the only link; it stretches over the whole card.
 */
import type { Gp } from '@/data/gp/types';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { aumText, asOfText, metricText } from '@/lib/atlas/aum';
import TickerTile from './TickerTile';
import DnaBar from './DnaBar';

export interface GpCardProps {
  g: Gp;
  lang?: Lang;
  /** Heading level of the name (default 3). */
  level?: 2 | 3;
}

export default function GpCard({ g, lang = 'de', level = 3 }: GpCardProps) {
  const t = translator(dict, lang);
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <article class="at-card" data-gp={g.id}>
      <div class="at-card-top">
        <TickerTile g={g} />
        <span class={`at-own ${g.listing ? 'is-listed' : 'is-private'}`}>
          {g.listing ? t('card.listed') : t('card.private')}
        </span>
      </div>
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
      <p class="at-card-aum">
        <span class="at-card-aum-value">{aumText(g.aum, lang)}</span>
        <span class="at-card-aum-meta">
          {metricText(g.aum)} · {t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })}
        </span>
      </p>
      <p class="at-card-cue">{g.cue}</p>
      <div class="at-card-foot">
        <DnaBar g={g} lang={lang} />
        <p class="at-card-tags">
          <span>{g.segment}</span>
          <span>{g.spec}</span>
        </p>
      </div>
    </article>
  );
}
