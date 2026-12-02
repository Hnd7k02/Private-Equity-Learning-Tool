/**
 * Display kerning for the big headings of the home page (Phase D): Plus Jakarta Sans 800 at a
 * tight tracking leaves gaps before a final «.», «:» or «?» and around hyphens («Anfassen .»,
 * «J‑Kurve»). The text is split into parts; the punctuation gets a class that pulls it in.
 */
export interface TypoPart {
  t: string;
  /** 'pk' for final punctuation, 'pkh' for an intra-word hyphen. */
  cls?: 'pk' | 'pkh';
}

export function displayParts(text: string): TypoPart[] {
  const out: TypoPart[] = [];
  const re = /(\p{L})-(?=\p{L})|([.:?])(?=\s|$)/gu;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index;
    if (m[1] !== undefined) {
      // hyphen after a letter: keep the letter in the text part
      out.push({ t: text.slice(last, i + m[1].length) });
      out.push({ t: '-', cls: 'pkh' });
      last = i + m[1].length + 1;
    } else {
      out.push({ t: text.slice(last, i) });
      out.push({ t: m[2]!, cls: 'pk' });
      last = i + 1;
    }
  }
  out.push({ t: text.slice(last) });
  return out.filter((p) => p.t.length > 0);
}
