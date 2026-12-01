/**
 * Sector DNA with evidence on tap for a profile page (§9 Profil). Thin island around DnaGrid so
 * the page only passes the house id.
 */
import { getGp } from '@/data/gp';
import type { Lang } from '@/i18n/types';
import DnaGrid from '@/components/atlas/DnaGrid';

export interface AtlasDnaProps {
  id: string;
  lang?: Lang;
}

export default function AtlasDna({ id, lang = 'de' }: AtlasDnaProps) {
  return <DnaGrid g={getGp(id)} lang={lang} idPrefix="profile" />;
}
