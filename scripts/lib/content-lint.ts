/**
 * Content lint rules (docs/MASTER_PROMPT.md §2), shared by scripts/lint-content.ts and the unit
 * tests. Pure functions on file text; the CLI walks src/.
 *
 * 1. Blocklist: words from docs/input/blocklist-sha256.json (only as SHA-256 hashes in the repo).
 *    Text in lower case is split into words of letters (incl. umlauts), digits and hyphens; each
 *    word and each hyphen part is hashed and compared.
 * 2. No «ß» anywhere (Swiss spelling).
 * 3. Percent with a no-break space: «8 %», never «8%» or «8 %» with a normal space. In code and
 *    style files (.astro, .tsx, .css) only «digit + normal space + %» is flagged, because CSS
 *    needs «50%».
 * 4. MDX: no typed-in amounts, percentages, multiples or grouped numbers outside <Num>/<Fact>
 *    (pattern from Forward First: numbers come from the calculation core or a sourced fact).
 */
import { createHash } from 'node:crypto';

export interface LintIssue {
  file: string;
  line: number;
  rule: 'blocklist' | 'eszett' | 'percent' | 'typed-number';
  message: string;
}

export function sha256(word: string): string {
  return createHash('sha256').update(word, 'utf8').digest('hex');
}

/** Words of letters (incl. umlauts and accents), digits and hyphens, lower case. */
export function words(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}-]+/gu) ?? [];
}

/** Candidate tokens of a word: the word itself and its hyphen parts. */
function candidates(word: string): string[] {
  const parts = word.split('-').filter(Boolean);
  return parts.length > 1 ? [word, ...parts] : [word];
}

function lineOf(text: string, index: number): number {
  let n = 1;
  for (let i = 0; i < index && i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

export function lintBlocklist(file: string, text: string, hashes: Set<string>): LintIssue[] {
  const out: LintIssue[] = [];
  const re = /[\p{L}\p{N}-]+/gu;
  for (const m of text.toLowerCase().matchAll(re)) {
    for (const c of candidates(m[0])) {
      if (hashes.has(sha256(c))) {
        out.push({
          file,
          line: lineOf(text, m.index ?? 0),
          rule: 'blocklist',
          message: 'word from the blocklist (D-02)',
        });
        break;
      }
    }
  }
  return out;
}

export function lintEszett(file: string, text: string): LintIssue[] {
  const out: LintIssue[] = [];
  for (const m of text.matchAll(/ß/g)) {
    out.push({ file, line: lineOf(text, m.index ?? 0), rule: 'eszett', message: '«ß» → «ss»' });
  }
  return out;
}

/** Percent rule. `code` = .astro/.tsx/.css: only «digit + normal space + %» is flagged. */
export function lintPercent(file: string, text: string, code: boolean): LintIssue[] {
  const out: LintIssue[] = [];
  // text: «8%», «8 %» and «{p} %» (a placeholder before a plain space); code: «8 %» only
  const re = code ? /\d %/g : /(?<!\\u00a)\d[ ]?%|\} %/g;
  for (const m of text.matchAll(re)) {
    out.push({
      file,
      line: lineOf(text, m.index ?? 0),
      rule: 'percent',
      message: `«${m[0]}» needs a no-break space before % («8 %»)`,
    });
  }
  return out;
}

/**
 * Removes everything from MDX that may legitimately contain digits: frontmatter, import/export
 * lines, code, HTML comments, JSX expressions, self-closing and paired component tags
 * (<Num/>, <Fact/>, <Formula>…</Formula>, figures) and attribute values.
 */
export function mdxProse(text: string): string {
  const blank = (s: string) => s.replace(/[^\n]/g, ' ');
  let t = text;
  t = t.replace(/^---\n[\s\S]*?\n---\n/, blank);
  t = t.replace(/^(import|export)\s.*$/gm, blank);
  t = t.replace(/```[\s\S]*?```/g, blank);
  t = t.replace(/`[^`\n]*`/g, blank);
  t = t.replace(/<!--[\s\S]*?-->/g, blank);
  t = t.replace(/\{\/\*[\s\S]*?\*\/\}/g, blank);
  // formulas and derivations keep their own notation (STIX)
  t = t.replace(/<Formula[\s\S]*?<\/Formula>/g, blank);
  // tags with attributes (Num, Fact, figures, callouts): the tag itself, not the children
  t = t.replace(/<[A-Za-z][^<>]*\/?>/g, blank);
  t = t.replace(/<\/[A-Za-z][^<>]*>/g, blank);
  t = t.replace(/\{[^{}\n]*\}/g, blank);
  return t;
}

/** Typed-in amounts, percentages, multiples, grouped and decimal numbers in MDX prose. */
const TYPED = [
  { re: /\b(USD|CHF|EUR|GBP)\s?\d/g, what: 'amount' },
  { re: /\d\s?(%|Prozent)/g, what: 'percentage' },
  { re: /\d\s?[×x](?![\p{L}])/gu, what: 'multiple' },
  { re: /\d[’']\d{3}/g, what: 'grouped number' },
  { re: /\d\.\d/g, what: 'decimal number' },
  { re: /\d\s?(Mio|Mrd|Bio)\./g, what: 'amount' },
];

export function lintTypedNumbers(file: string, text: string): LintIssue[] {
  const prose = mdxProse(text);
  const out: LintIssue[] = [];
  for (const { re, what } of TYPED) {
    for (const m of prose.matchAll(re)) {
      out.push({
        file,
        line: lineOf(prose, m.index ?? 0),
        rule: 'typed-number',
        message: `typed-in ${what} «${m[0]}»: use <Num of="…" /> or <Fact id="…" />`,
      });
    }
  }
  return out;
}

export interface LintOptions {
  hashes: Set<string>;
}

/** All rules for one file, chosen by extension. */
export function lintFile(file: string, text: string, opts: LintOptions): LintIssue[] {
  const f = file.replace(/\\/g, '/');
  const code = /\.(astro|tsx|css)$/.test(f);
  // Text files: content, dictionaries, data. Other .ts files (lib, client, scripts) are code.
  const textTs = /(^|\/)src\/(content|i18n|data)\/.*\.ts$/.test(f);
  const text_ = /\.(mdx?|json)$/.test(f) || textTs;
  const issues = [...lintBlocklist(file, text, opts.hashes), ...lintEszett(file, text)];
  if (code || text_) issues.push(...lintPercent(file, text, code));
  if (file.endsWith('.mdx')) issues.push(...lintTypedNumbers(file, text));
  return issues;
}
