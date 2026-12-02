/**
 * Comparison of 2–3 houses (§9 Vergleich): three labelled selects (default Blackstone, KKR,
 * Partners Group, or ?a=…&b=…&c=… from the URL), the same fields in the same order side by
 * side, rows with differing values marked with a text chip (not colour only). Sector DNA and
 * positions side by side with large gaps flagged. Phones stack the houses inside each row.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { ATLAS, GPS, getGp, type Fields, type Gp } from '@/data/gp';
import { atlas as dict, type AtlasKey } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { aumText, asOfText, metricText } from '@/lib/atlas/aum';
import { STATUS_TONE } from '@/lib/atlas/deals';
import {
  DEFAULT_COMPARE,
  allEqual,
  outliers,
  categorical,
  compareQuery,
  heatRows,
  listingDiffers,
  parseCompare,
  positionRows,
  setSlot,
  type CategoricalKey,
} from '@/lib/atlas/compare';
import TickerTile from '@/components/atlas/TickerTile';
import { levelSr } from '@/lib/atlas/levels';
import { readQuery, writeQuery } from '@/lib/url';

export interface AtlasCompareProps {
  lang?: Lang;
}

const POS_THRESHOLD = 30;
const TEXT_FIELDS: Array<keyof Fields> = [
  'dna',
  'sector',
  'sweet',
  'strategies',
  'archetypes',
  'geo',
  'playbook',
];

export default function AtlasCompare({ lang = 'de' }: AtlasCompareProps) {
  const t = translator(dict, lang);
  const [ids, setIds] = useState<string[]>([...DEFAULT_COMPARE]);
  const known = GPS.map((g) => g.id);

  useEffect(() => {
    const fromUrl = parseCompare(readQuery().toString(), known);
    if (fromUrl.join() !== ids.join()) setIds(fromUrl);
  }, []);

  const update = (next: string[]) => {
    setIds(next);
    // query of the page or of the hash route in the offline file (src/lib/url.ts, D-48);
    // without history (sandboxed preview) the selection still works
    writeQuery(new URLSearchParams(compareQuery(next).slice(1)));
  };

  const gps = ids.map((id) => getGp(id));
  const n = gps.length;
  const levels = ATLAS.meta.heatLevels;

  const marker = (differs: boolean) => (
    <span class={`at-cmp-mark ${differs ? 'is-diff' : 'is-same'}`}>
      {differs ? t('cmp.differs') : t('cmp.same')}
    </span>
  );

  // Only the cells that stand out are marked (two equal values and one different: one mark).
  const cells = (
    render: (g: Gp, i: number) => ComponentChildren,
    diff: boolean | readonly boolean[] = false,
  ) => (
    <div class="at-cmp-cells" style={`--n:${n}`}>
      {gps.map((g, i) => (
        <div
          key={g.id}
          class={`at-cmp-cell${(Array.isArray(diff) ? diff[i] : diff) ? ' is-diff' : ''}`}
        >
          <a class="at-cmp-who" href={atlasPath(g.id, lang)}>
            <TickerTile g={g} size="sm" />
            <span>{g.name}</span>
          </a>
          <div class="at-cmp-val">{render(g, i)}</div>
        </div>
      ))}
    </div>
  );

  const catRow = (key: CategoricalKey, label: AtlasKey) => {
    const values = gps.map((g) => (key === 'region' ? g.region : categorical(g, key)));
    const differs = key === 'listing' ? listingDiffers(gps) : !allEqual(values);
    const odd = outliers(
      key === 'listing' ? gps.map((g) => (g.listing ? g.listing.exchange : 'private')) : values,
    );
    return (
      <section class={`at-cmp-row at-cmp-row--short${differs ? ' is-diff' : ''}`} key={key}>
        <h3 class="at-cmp-label">
          {t(label)} {marker(differs)}
        </h3>
        {cells(
          (g) =>
            key === 'listing' ? (
              g.listing ? (
                <span class="at-pchip is-listing">
                  {t('tile.listed', { exchange: g.listing.exchange, ticker: g.listing.ticker })}
                </span>
              ) : (
                <span class="at-own is-private">{t('card.private')}</span>
              )
            ) : (
              <span class="at-cmp-strong">{categorical(g, key)}</span>
            ),
          differs ? odd : false,
        )}
      </section>
    );
  };

  const heat = heatRows(gps, ATLAS.sectors.length);
  const pos = positionRows(
    gps,
    ATLAS.axes.map((a) => a.id),
    POS_THRESHOLD,
  );
  const heatDiffers = heat.some((r) => r.differs);
  const posDiffers = pos.some((r) => r.differs);

  return (
    <div class="at-cmp">
      <section class="at-cmp-pick card" aria-labelledby="at-cmp-pick">
        <h2 id="at-cmp-pick" class="at-flabel">
          {t('cmp.pick')}
        </h2>
        <div class="at-cmp-selects">
          {[0, 1, 2].map((slot) => (
            <div key={slot} class="at-cmp-select">
              <label for={`at-cmp-${slot}`}>{t('cmp.slot', { n: slot + 1 })}</label>
              <select
                id={`at-cmp-${slot}`}
                value={ids[slot] ?? ''}
                onChange={(e) =>
                  update(setSlot(ids, slot, (e.target as HTMLSelectElement).value || null))
                }
              >
                {slot === 2 && <option value="">{t('cmp.none')}</option>}
                {GPS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <p class="at-cmp-legend">{t('cmp.legend', { n: POS_THRESHOLD })}</p>
      </section>

      <p class="sr-only" role="status" aria-live="polite">
        {t('cmp.status', { list: gps.map((g) => g.name).join(', ') })}
      </p>
      <div class="at-cmp-table">
        <div class="at-cmp-heads" style={`--n:${n}`} aria-hidden="true">
          {gps.map((g) => (
            <span key={g.id} class="at-cmp-head">
              <TickerTile g={g} size="md" />
              <span class="at-cmp-head-name">{g.name}</span>
            </span>
          ))}
        </div>

        {catRow('region', 'cmp.region')}
        {catRow('segment', 'cmp.segment')}
        {catRow('spec', 'cmp.spec')}
        {catRow('listing', 'cmp.listing')}
        {catRow('founded', 'cmp.founded')}

        <section class="at-cmp-row at-cmp-row--short">
          <h3 class="at-cmp-label">{t('cmp.aum')}</h3>
          {cells((g) => (
            <>
              <span class="at-cmp-num">{aumText(g.aum, lang)}</span>
              <span class="at-cmp-sub">
                {metricText(g.aum)} · {t('aum.asOf', { date: asOfText(g.aum.asOf, lang) })}
              </span>
            </>
          ))}
        </section>

        <section class="at-cmp-row">
          <h3 class="at-cmp-label">{t('cmp.cue')}</h3>
          {cells((g) => (
            <p class="at-cmp-cue">{g.cue}</p>
          ))}
        </section>

        <section class={`at-cmp-row${heatDiffers ? ' is-diff' : ''}`}>
          <h3 class="at-cmp-label">
            {t('cmp.dna')} {marker(heatDiffers)}
          </h3>
          {cells((g) => (
            <ul class="at-cmp-bars">
              {g.heat.map((h, i) => (
                <li key={i} class={heat[i]?.differs ? 'is-diff' : ''}>
                  <span class="at-cmp-bar-label">{ATLAS.sectors[i]}</span>
                  <span class="at-cmp-bar-track" aria-hidden="true">
                    <span
                      class={`at-cmp-bar-fill lv-${h.level}`}
                      style={`--v:${(h.level + 1) / 4}`}
                    />
                  </span>
                  <span class="at-cmp-bar-val">{levels[h.level]}</span>
                  <span class="sr-only">{levelSr(h.level, lang)}</span>
                </li>
              ))}
            </ul>
          ))}
        </section>

        <section class={`at-cmp-row${posDiffers ? ' is-diff' : ''}`}>
          <h3 class="at-cmp-label">
            {t('cmp.positions')} {marker(posDiffers)}
          </h3>
          {cells((g) => (
            <ul class="at-cmp-bars">
              {ATLAS.axes.map((a, i) => (
                <li key={a.id} class={pos[i]?.differs ? 'is-diff' : ''}>
                  <span class="at-cmp-bar-label">{t(`axis.${a.id}`)}</span>
                  <span class="at-cmp-bar-track" aria-hidden="true">
                    <span class="at-cmp-bar-dot" style={`--v:${g.pos[a.id] / 100}`} />
                  </span>
                  <span class="at-cmp-bar-val">{g.pos[a.id]}</span>
                </li>
              ))}
            </ul>
          ))}
        </section>

        {TEXT_FIELDS.map((k) => {
          const any = gps.some((g) => (g.fields[k] ?? '').trim() !== '');
          if (!any) return null;
          return (
            <section class="at-cmp-row" key={k}>
              <h3 class="at-cmp-label">{t(`field.${k}`)}</h3>
              {cells((g) =>
                g.fields[k] ? (
                  <p class="at-cmp-text">{g.fields[k]}</p>
                ) : (
                  <p class="at-cmp-empty">{t('cmp.onlyFull')}</p>
                ),
              )}
            </section>
          );
        })}

        <section class="at-cmp-row">
          <h3 class="at-cmp-label">{t('cmp.deals')}</h3>
          {cells((g) => (
            <ul class="at-cmp-deals">
              {g.deals.map((d) => (
                <li key={d.n}>
                  <span>{d.n}</span>
                  <span class={`at-status tone-${STATUS_TONE[d.s]}`}>{t(`status.${d.s}`)}</span>
                </li>
              ))}
            </ul>
          ))}
        </section>

        <section class="at-cmp-row">
          <h3 class="at-cmp-label">{t('cmp.watch')}</h3>
          {cells((g) => (
            <ul class="at-cmp-watch">
              {g.watch.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ))}
        </section>
      </div>
    </div>
  );
}
