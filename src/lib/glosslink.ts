/**
 * Automatic glossary links (§11): the first mention of each term per section becomes a link
 * that opens the glossary popover. Pure functions; the rehype plugin in
 * src/lib/rehype-glossary.ts applies them to the text nodes of a section.
 */
import type { GlossaryEntry } from '@/data/glossary-types';

export interface CompiledTerm {
  id: string;
  re: RegExp;
  prio: number;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Term without a trailing abbreviation in brackets: «General Partner (GP)» → «General Partner». */
export function baseTerm(term: string): string {
  return term.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

/** Builds the regex of an entry: its own `re`, or the term literally on word boundaries. */
export function compileTerm(e: GlossaryEntry): CompiledTerm {
  const source = e.re ?? `(?<![\\p{L}\\p{N}])${escape(baseTerm(e.term))}(?![\\p{L}\\p{N}])`;
  const flags = `${e.cs ? '' : 'i'}gu`;
  return { id: e.id, re: new RegExp(source, flags), prio: e.prio ?? 0 };
}

export function compileTerms(entries: readonly GlossaryEntry[]): CompiledTerm[] {
  return entries.map(compileTerm);
}

export interface Match {
  id: string;
  start: number;
  end: number;
  prio: number;
}

/** All matches of all terms not yet used, without overlaps (earlier wins, then prio, then length). */
export function findMatches(
  text: string,
  terms: readonly CompiledTerm[],
  used: ReadonlySet<string>,
): Match[] {
  const raw: Match[] = [];
  for (const t of terms) {
    if (used.has(t.id)) continue;
    t.re.lastIndex = 0;
    const m = t.re.exec(text);
    if (m && m[0].length > 0) {
      raw.push({ id: t.id, start: m.index, end: m.index + m[0].length, prio: t.prio });
    }
  }
  raw.sort((a, b) => a.start - b.start || b.prio - a.prio || b.end - b.start - (a.end - a.start));
  const out: Match[] = [];
  let lastEnd = -1;
  for (const m of raw) {
    if (m.start < lastEnd) continue;
    out.push(m);
    lastEnd = m.end;
  }
  return out;
}

export type Segment = { text: string; id?: string };

/**
 * Splits `text` into plain and linked segments. Each term id is linked at most once; `used`
 * collects the ids linked so far in the section (mutated).
 */
export function linkSegments(
  text: string,
  terms: readonly CompiledTerm[],
  used: Set<string>,
): Segment[] {
  const matches = findMatches(text, terms, used);
  if (!matches.length) return [{ text }];
  const out: Segment[] = [];
  let pos = 0;
  for (const m of matches) {
    if (used.has(m.id)) continue;
    if (m.start > pos) out.push({ text: text.slice(pos, m.start) });
    out.push({ text: text.slice(m.start, m.end), id: m.id });
    used.add(m.id);
    pos = m.end;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
}
