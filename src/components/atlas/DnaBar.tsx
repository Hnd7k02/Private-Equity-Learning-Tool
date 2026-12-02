/**
 * Sector DNA bar (design C-Start: GP cards): six segments whose height and blue density follow the
 * heat level 0–3, with the short sector labels underneath. The level is encoded twice (height and
 * density) and spelled out in the accessible name, so colour is never the only signal.
 */
import type { Gp } from '@/data/gp/types';
import { ATLAS } from '@/data/gp';
import { spokenLevels } from '@/lib/atlas/levels';
import { atlas as dict } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { SECTOR_SHORT, dnaSummary } from '@/lib/atlas/heat';
import './atlas-base.css';

export interface DnaBarProps {
  g: Pick<Gp, 'heat' | 'name'>;
  lang?: Lang;
  /** Hide the short labels (very compact places). */
  compact?: boolean;
}

export default function DnaBar({ g, lang = 'de', compact = false }: DnaBarProps) {
  const t = translator(dict, lang);
  const summary = dnaSummary(g, ATLAS.sectors, spokenLevels(lang));
  return (
    <div class="at-dnabar" role="img" aria-label={t('dna.aria', { name: g.name, summary })}>
      <div class="at-dnabar-bars">
        {g.heat.map((h, i) => (
          <span key={i} class={`at-dnabar-seg lv-${h.level}`} />
        ))}
      </div>
      {!compact && (
        <div class="at-dnabar-labels" aria-hidden="true">
          {SECTOR_SHORT.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
    </div>
  );
}
