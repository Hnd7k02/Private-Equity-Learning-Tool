/**
 * Display-heading helper (Phase D, kerning): Plus Jakarta Sans 800 at large sizes leaves a
 * visible gap before a trailing «.», «:» or «?». Split it off and render it as
 * `<span class="pk">.</span>` (base.css pulls it 0.06 em closer). Text without such an ending
 * comes back unchanged with an empty second part.
 *
 *   const [body, punct] = splitDisplayPunct('Tiefpunkt erreicht.');
 *   <h1>{body}{punct && <span class="pk">{punct}</span>}</h1>
 */
export function splitDisplayPunct(text: string): [string, string] {
  const m = /^([\s\S]*?\S)([.:?!])$/.exec(text);
  return m ? [m[1]!, m[2]!] : [text, ''];
}
