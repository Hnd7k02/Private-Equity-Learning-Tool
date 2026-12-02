/**
 * Sector DNA grid with evidence on tap (§9 Profil, design B-Atlas «Sektor-DNA»): six tiles in heat
 * density (Selective, Active, Strong, Core Edge), each a real button. The selected tile shows its
 * evidence in the panel below (announced politely). Without JavaScript the strongest sector's
 * evidence is visible and the full list sits in a disclosure.
 */
import { useState } from 'preact/hooks';
import type { Gp } from '@/data/gp/types';
import { ATLAS } from '@/data/gp';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { defaultSector } from '@/lib/atlas/heat';
import { levelScale, levelSr } from '@/lib/atlas/levels';

export interface DnaGridProps {
  g: Pick<Gp, 'id' | 'heat' | 'name'>;
  lang?: Lang;
  /** Prefix for element ids (several grids on one page). */
  idPrefix?: string;
  /** Show the «all evidence» disclosure (text alternative). */
  list?: boolean;
}

export default function DnaGrid({ g, lang = 'de', idPrefix = 'dna', list = true }: DnaGridProps) {
  const t = translator(dict, lang);
  const levels = ATLAS.meta.heatLevels;
  const sectors = ATLAS.sectors;
  const [sel, setSel] = useState(() => defaultSector(g));
  const panelId = `${idPrefix}-${g.id}-evidence`;
  const cur = g.heat[sel];
  const evidence = cur?.evidence.trim() ?? '';
  return (
    <div class="at-dna">
      <div class="at-dna-grid" role="group" aria-label={t('dna.title')}>
        {g.heat.map((h, i) => (
          <button
            key={i}
            type="button"
            class={`at-dna-tile lv-${h.level}`}
            aria-pressed={sel === i}
            aria-controls={panelId}
            onClick={() => setSel(i)}
          >
            <span class="at-dna-sector">{sectors[i]}</span>
            <span class="at-dna-level">
              <span class="at-dna-pips" aria-hidden="true">
                {[1, 2, 3].map((p) => (
                  <i key={p} class={h.level >= p ? 'on' : ''} />
                ))}
              </span>
              {levels[h.level]}
            </span>
            <span class="sr-only">{levelSr(h.level, lang)}</span>
          </button>
        ))}
      </div>
      <div class="at-dna-panel" id={panelId} role="status" aria-live="polite">
        <p class="at-dna-panel-head">
          <span class="at-dna-panel-sector">{sectors[sel]}</span>
          <span class={`at-heat-chip lv-${cur?.level ?? 0}`}>{levels[cur?.level ?? 0]}</span>
          <span class="at-dna-panel-de">{t(`level.${(cur?.level ?? 0) as 0 | 1 | 2 | 3}`)}</span>
        </p>
        <p class="at-dna-panel-text">
          {evidence ? (
            <>
              <span class="at-dna-panel-label">{t('dna.evidence')}: </span>
              {evidence}
            </>
          ) : (
            t('dna.noEvidence')
          )}
        </p>
      </div>
      <p class="at-dna-scale">{levelScale(lang)}</p>
      {list && (
        <details class="at-dna-list">
          <summary>{t('dna.allEvidence')}</summary>
          <ul>
            {g.heat.map((h, i) => (
              <li key={i}>
                <b>{sectors[i]}</b> · {levels[h.level]} ({t(`level.${h.level}`)})
                {h.evidence.trim() ? `: ${h.evidence}` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
