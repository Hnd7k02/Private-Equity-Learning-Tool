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

// The regexes of this file write ], (, ) and | as unicode escapes (backslash u005d and so on)
// instead of backslash + the character: only tested escapes travel by mail with the offline
// file (D-48).
const escape = (s: string) => s.replace(/[.*+?^${}()|[\u005d\\]/g, '\\$&');

/** Term without a trailing abbreviation in brackets: «General Partner (GP)» → «General Partner». */
export function baseTerm(term: string): string {
  return term.replace(/\s*\u0028[^)]*\u0029\s*$/, '').trim();
}

/** Builds the regex of an entry: its own `re`, or the term literally on word boundaries. */
export function compileTerm(e: GlossaryEntry): CompiledTerm {
  const source = e.re ?? `(?<![\\p{L}\\p{N}])${escape(baseTerm(e.term))}(?![\\p{L}\\p{N}])`;
  const flags = `${e.cs ? '' : 'i'}gu`;
  return { id: e.id, re: new RegExp(source, flags), prio: e.prio ?? 0 };
}

export function compileTerms(entries: readonly GlossaryEntry[]): CompiledTerm[] {
  const out: CompiledTerm[] = [];
  for (const e of entries) {
    // A browser without lookbehind (Safari before 16.4) cannot compile some term patterns: that
    // term stays unlinked instead of stopping the glossary (D-49, review I9).
    try {
      out.push(compileTerm(e));
    } catch {
      /* skip this term */
    }
  }
  return out;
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

/**
 * Text blocks of an MDX section body as the glossary script sees them: without imports, code,
 * headings, formulas, numbers, links and JSX tags (their text content stays). The client skips
 * the same parts (src/client/glossary.ts), so the order of first mentions matches the links.
 */
export function mdxTextBlocks(body: string): string[] {
  const text = body
    .replace(/^(?:import|export)\s.*$/gm, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/<Formula(?![\w])[\s\S]*?<\/Formula>/g, '\n\n')
    .replace(/<(?:Num|Fact)(?![\w])[^>]*\/>/g, ' ')
    .replace(/^#{1,6}\s.*$/gm, '\n')
    .replace(/<summary(?![\w])[\s\S]*?<\/summary>/g, ' ')
    .replace(/\u005b([^\u005d]*)\u005d\u0028[^)]*\u0029/g, ' ')
    .replace(/<\/?[A-Za-z][^>]*>/g, '\n\n')
    .replace(/\{[^{}]*\}/g, ' ')
    .replace(/^\s*\u007c?\s*:?-{3,}.*$/gm, '')
    .replace(/[*_|]/g, ' ');
  return text
    .split(/\n\s*\n/)
    .map((b) => b.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** Glossary ids of a section in the order of their first mention (at most `max`). */
export function sectionTerms(body: string, terms: readonly CompiledTerm[], max = 8): string[] {
  const used = new Set<string>();
  const out: string[] = [];
  for (const block of mdxTextBlocks(body)) {
    for (const seg of linkSegments(block, terms, used)) {
      if (seg.id) out.push(seg.id);
      if (out.length >= max) return out;
    }
  }
  return out;
}
