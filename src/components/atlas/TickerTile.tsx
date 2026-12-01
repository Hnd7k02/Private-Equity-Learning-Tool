/**
 * Ticker tile (listed houses: ticker on a dark tile) or monogram (partner-owned: abbreviation on
 * an outlined tile), mono font, never a logo (D-15). Decorative: the name and the listing chip
 * next to it carry the information, so the tile is hidden from assistive technology.
 */
import type { Gp } from '@/data/gp/types';
import { tileText } from '@/lib/atlas/aum';
import './atlas-base.css';

export interface TickerTileProps {
  g: Pick<Gp, 'listing' | 'abbr'>;
  size?: 'sm' | 'md' | 'lg';
}

export default function TickerTile({ g, size = 'md' }: TickerTileProps) {
  const text = tileText(g);
  return (
    <span
      class={`at-tile at-tile--${size} ${g.listing ? 'is-listed' : 'is-private'}`}
      data-len={text.length > 3 ? 'long' : 'short'}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}
