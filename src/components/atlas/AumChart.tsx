/**
 * AuM size comparison (§9 Galerie): horizontal bars, largest first, each with its «Stand». Houses
 * without a comparable number are listed below with «keine Angabe». The bars are an ordered list
 * of links (text alternative built in); bars of houses outside the current gallery filter dim.
 */
import type { Gp } from '@/data/gp/types';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import {
  aumBars,
  aumText,
  aumTicks,
  asOfText,
  metricText,
  normalizeAmounts,
} from '@/lib/atlas/aum';
import { FX_NOTE } from '@/lib/atlas/notes';
import { fmtNumber } from '@/lib/format';
import TickerTile from './TickerTile';

export interface AumChartProps {
  gps: readonly Gp[];
  lang?: Lang;
  /** Ids inside the current filter; all when omitted. */
  active?: ReadonlySet<string>;
}

export default function AumChart({ gps, lang = 'de', active }: AumChartProps) {
  const t = translator(dict, lang);
  const { bars, missing, max } = aumBars(gps);
  const ticks = aumTicks(max, 4);
  const byId = new Map(gps.map((g) => [g.id, g]));
  const on = (id: string) => !active || active.has(id);
  return (
    <section class="at-aum card" aria-labelledby="at-aum-title">
      <div class="at-aum-head">
        <h2 id="at-aum-title" class="at-h2">
          {t('aum.title')}
        </h2>
        <p class="at-aum-sub">{t('aum.sub')}</p>
      </div>
      <div class="at-aum-scale" aria-hidden="true">
        <span class="at-aum-scale-track">
          {ticks.map((v) => (
            <span key={v} class="at-aum-tick" style={{ left: `${(v / max) * 100}%` }}>
              {fmtNumber(v, lang)}
            </span>
          ))}
          <span class="at-aum-unit">{t('aum.unit')}</span>
        </span>
      </div>
      <ol class="at-aum-list" aria-label={t('aum.listLabel')}>
        {bars.map((b, i) => {
          const g = byId.get(b.id)!;
          return (
            <li
              key={b.id}
              class={`at-aum-item${on(b.id) ? '' : ' is-dim'}`}
              style={`--share:${b.share.toFixed(4)};--i:${i}`}
            >
              <a class="at-aum-row" href={atlasPath(g.id, lang)}>
                <span class="at-aum-name">
                  <TickerTile g={g} size="sm" />
                  <span class="at-aum-name-text">{g.name}</span>
                </span>
                <span class="at-aum-track" aria-hidden="true">
                  {ticks.slice(1).map((v) => (
                    <span key={v} class="at-aum-grid" style={{ left: `${(v / max) * 100}%` }} />
                  ))}
                  <span class="at-aum-fill" />
                </span>
                <span class="at-aum-value">
                  <span class="at-aum-num">{aumText(g.aum, lang)}</span>
                  <span class="at-aum-asof">
                    {t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {missing.length > 0 && (
        <div class="at-aum-missing">
          <h3 class="at-aum-missing-title">{t('aum.missing')}</h3>
          <ul>
            {missing.map((id) => {
              const g = byId.get(id)!;
              return (
                <li key={id} class={on(id) ? '' : 'is-dim'}>
                  <a href={atlasPath(g.id, lang)} class="at-aum-missing-link">
                    <TickerTile g={g} size="sm" />
                    <span>{g.name}</span>
                  </a>
                  <span class="at-aum-none">{t('aum.none')}</span>
                  <span class="at-aum-missing-note">
                    {normalizeAmounts(g.aum.display, lang)} · {metricText(g.aum)} ·{' '}
                    {t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p class="at-aum-fx">{FX_NOTE}</p>
    </section>
  );
}
