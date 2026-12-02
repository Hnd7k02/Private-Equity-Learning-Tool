/**
 * Display versions of the notes in the atlas meta data (input stays unchanged, docs/input/README.md):
 * the positions note without the internal field name «(pos, 0–100)», the FX note with the German
 * abbreviation «EZB» instead of «ECB». Used by the atlas pages; the about page can import them too.
 */
import { ATLAS } from '@/data/gp';

/** "Positionen (pos, 0–100) und …" → "Positionen (Skala 0–100) und …". */
export function cleanPositionsNote(note: string): string {
  return note.replace(/\u0028\s*pos\s*,\s*/g, '(Skala ');
}

/** "ECB-Referenzkurs" → "EZB-Referenzkurs" (whole word; without \b, not a mail-safe escape, D-48). */
export function cleanFxNote(note: string): string {
  return note.replace(/(^|[^\w])ECB(?![\w])/g, '$1EZB');
}

export const POSITIONS_NOTE = cleanPositionsNote(ATLAS.meta.positionsNote);
export const FX_NOTE = cleanFxNote(ATLAS.meta.fxNote);
