/**
 * Glossary data (§11, T-411): ids, categories, modules and cross references, text rules for the
 * definitions, and the regexes of the automatic links (src/lib/glosslink.ts): every regex
 * compiles, links its own term (the more specific term wins overlaps via prio), does not match
 * inside other words, and behaves as expected on positive and negative example sentences.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GLOSSARY, type GlossaryEntry } from '@/data/glossary';
import { GLOSSARY_CATEGORIES } from '@/data/glossary-types';
import { MODULES } from '@/data/modules';
import { baseTerm, compileTerm, compileTerms, linkSegments } from '@/lib/glosslink';

interface SeedEntry {
  id: string;
  term: string;
  def: string;
  ex?: string;
}

const seed = JSON.parse(
  readFileSync(join(process.cwd(), 'src/data/glossary-seed.json'), 'utf8'),
) as SeedEntry[];
const SEED_IDS = new Set(seed.map((s) => s.id));
const REVISED_DEF = new Set(['carry', 'segments']);
const REVISED_EX = new Set(['carry', 'ev', 'ebitda', 'multiple', 'fpaum', 'aum', 'segments']);
/** Entries added on top of the seed: they follow the stricter text rules. */
const ADDED = GLOSSARY.filter((e) => !SEED_IDS.has(e.id));
const IDS = new Set(GLOSSARY.map((e) => e.id));
const terms = compileTerms(GLOSSARY);

/** Linked segments of `text` in a fresh section, as [id, linked text]. */
function links(text: string): Array<[string, string]> {
  return linkSegments(text, terms, new Set()).flatMap((s) =>
    s.id ? [[s.id, s.text] as [string, string]] : [],
  );
}
const linkedIds = (text: string) => links(text).map(([id]) => id);

/** Sentences of a definition: split after . ! ? when a capital letter or « follows. */
const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=[«\p{Lu}])/u).filter(Boolean);

/** Canonical phrase of an entry: the term without brackets, or an override for «A / B» terms. */
const CANON: Record<string, string> = {
  gp: 'GP',
  lp: 'LP',
  mbo: 'MBO',
  'geld-zeitgewichtet': 'geldgewichtete Rendite',
};
const canon = (e: GlossaryEntry) => CANON[e.id] ?? baseTerm(e.term);

describe('glossary data', () => {
  it('has about 120 to 160 entries with unique, kebab-case ids and unique terms', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(110);
    expect(GLOSSARY.length).toBeLessThanOrEqual(160);
    expect(IDS.size).toBe(GLOSSARY.length);
    for (const e of GLOSSARY) expect(e.id, e.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const termsLower = new Set(GLOSSARY.map((e) => e.term.toLowerCase()));
    expect(termsLower.size).toBe(GLOSSARY.length);
  });

  it('keeps every seed entry with its wording', () => {
    expect(seed).toHaveLength(28);
    for (const s of seed) {
      const e = GLOSSARY.find((g) => g.id === s.id);
      expect(e, s.id).toBeDefined();
      expect(e!.term, s.id).toBe(s.term);
      // Deliberate revisions (DECISIONS D-31): examples with figures of real houses (no source,
      // outdated), non-Swiss number formats («12x»), carry wording without the catch-up and the
      // capital structure «oben/unten» that contradicted module 08. Everything else is unchanged.
      if (REVISED_DEF.has(s.id)) expect(e!.def, s.id).not.toBe(s.def);
      else expect(e!.def, s.id).toBe(s.def);
      if (REVISED_EX.has(s.id)) expect(e!.ex, s.id).not.toBe(s.ex);
      else expect(e!.ex, s.id).toBe(s.ex);
    }
  });

  it('uses only known categories and module slugs', () => {
    const slugs = new Set(MODULES.map((m) => m.slug));
    for (const e of GLOSSARY) {
      expect(GLOSSARY_CATEGORIES, e.id).toContain(e.cat);
      if (e.module !== undefined) expect(slugs.has(e.module), `${e.id}: ${e.module}`).toBe(true);
    }
    for (const c of GLOSSARY_CATEGORIES) {
      expect(
        GLOSSARY.some((e) => e.cat === c),
        c,
      ).toBe(true);
    }
    // every module teaches at least three terms
    for (const m of MODULES) {
      expect(GLOSSARY.filter((e) => e.module === m.slug).length, m.slug).toBeGreaterThanOrEqual(3);
    }
  });

  it('links only to existing entries, never to itself and without duplicates', () => {
    for (const e of GLOSSARY) {
      const see = e.see ?? [];
      expect(new Set(see).size, e.id).toBe(see.length);
      for (const id of see) {
        expect(IDS.has(id), `${e.id} → ${id}`).toBe(true);
        expect(id, e.id).not.toBe(e.id);
      }
    }
  });

  it('gives every added entry an English term, example, related terms, module and regex', () => {
    expect(ADDED.length).toBeGreaterThanOrEqual(80);
    for (const e of ADDED) {
      expect(e.en.trim(), e.id).not.toBe('');
      expect(e.ex?.trim(), e.id).toBeTruthy();
      expect(e.see?.length ?? 0, e.id).toBeGreaterThan(0);
      expect(e.module, e.id).toBeTruthy();
      expect(e.re, e.id).toBeTruthy();
      expect(typeof e.prio, e.id).toBe('number');
    }
  });
});

describe('glossary texts', () => {
  const fields = (e: GlossaryEntry) => [e.term, e.en, e.def, e.ex ?? ''];

  it('uses Swiss spelling and a no-break space before %', () => {
    for (const e of GLOSSARY) {
      for (const f of fields(e)) {
        expect(f, e.id).not.toMatch(/ß/);
        expect(f, e.id).not.toMatch(/\d[ ]?%/);
        for (const m of f.matchAll(/%/g)) expect(f[(m.index ?? 0) - 1], e.id).toBe(' ');
      }
    }
  });

  it('keeps added definitions to one or two short sentences without digits', () => {
    for (const e of ADDED) {
      expect(e.def.length, e.id).toBeLessThanOrEqual(320);
      expect(sentences(e.def).length, `${e.id}: ${e.def}`).toBeGreaterThanOrEqual(1);
      expect(sentences(e.def).length, `${e.id}: ${e.def}`).toBeLessThanOrEqual(2);
      expect(e.def, e.id).toMatch(/[.!?]$/);
      expect(e.def, e.id).not.toMatch(/\d/);
      // generic examples: no numbers that would need a source
      expect(e.ex ?? '', e.id).not.toMatch(/\d/);
      expect((e.ex ?? '').length, e.id).toBeLessThanOrEqual(240);
    }
  });
});

describe('glossary regexes', () => {
  it('compiles every regex and none matches the empty string', () => {
    for (const e of GLOSSARY) {
      expect(() => compileTerm(e), e.id).not.toThrow();
      const { re } = compileTerm(e);
      expect(new RegExp(re.source, re.flags.replace('g', '')).test(''), e.id).toBe(false);
    }
  });

  it('links every term on its own canonical phrase (specific terms win overlaps)', () => {
    for (const e of GLOSSARY) {
      const segs = linkSegments(canon(e), terms, new Set());
      expect(segs[0]?.id, `${e.id}: «${canon(e)}» → ${JSON.stringify(segs)}`).toBe(e.id);
    }
  });

  it('does not link added terms inside other words', () => {
    for (const e of ADDED) {
      const text = `Zy${canon(e)}yz`;
      expect(linkedIds(text), `${e.id}: «${text}»`).not.toContain(e.id);
    }
  });

  // [sentence, id that must be linked, exact linked text]
  const POSITIVE: Array<[string, string, string]> = [
    ['Der Fonds verschickt einen Capital Call.', 'capital-call', 'Capital Call'],
    ['Die Abrufe kommen gestaffelt.', 'capital-call', 'Abrufe'],
    ['Ein Kapitalabruf pro Quartal.', 'capital-call', 'Kapitalabruf'],
    ['Deine Zusage bleibt verbindlich.', 'zusage', 'Zusage'],
    ['Das Commitment zählt.', 'zusage', 'Commitment'],
    ['Das Commitment Pacing plant die Jahre.', 'commitment-pacing', 'Commitment Pacing'],
    ['Ein hohes GP Commitment zeigt Vertrauen.', 'gp-commitment', 'GP Commitment'],
    ['Overcommitment ist nötig.', 'overcommitment', 'Overcommitment'],
    ['Der GP entscheidet allein.', 'gp', 'GP'],
    ['Der General Partner führt den Fonds.', 'gp', 'General Partner'],
    ['Viele LPs zahlen ein.', 'lp', 'LPs'],
    ['Eine Limited Partnership hat zwei Rollen.', 'limited-partnership', 'Limited Partnership'],
    [
      'Das Limited Partnership Agreement regelt alles.',
      'fondsvertrag',
      'Limited Partnership Agreement',
    ],
    ['Die Fondsverträge sind lang.', 'fondsvertrag', 'Fondsverträge'],
    ['Die Fondslaufzeit endet.', 'laufzeit', 'Fondslaufzeit'],
    ['Die Management Fee sinkt.', 'management-fee', 'Management Fee'],
    ['Der Management Fee Offset hilft.', 'fee-offset', 'Management Fee Offset'],
    ['Der NAV-Wert sinkt.', 'nav', 'NAV'],
    ['Kauf mit NAV-Abschlag.', 'nav-abschlag', 'NAV-Abschlag'],
    ['Der Preis liegt mit Abschlag auf den NAV tiefer.', 'nav-abschlag', 'Abschlag auf den NAV'],
    ['Die Netto-IRR ist tiefer.', 'irr', 'IRR'],
    ['Der interne Zinsfuss misst das Timing.', 'irr', 'interne Zinsfuss'],
    ['Die KS-PME liegt über eins.', 'pme', 'KS-PME'],
    ['Der TVPI steigt, der DPI auch.', 'tvpi', 'TVPI'],
    ['Der TVPI steigt, der DPI auch.', 'dpi', 'DPI'],
    ['Die J-Kurve dreht ins Plus.', 'j-kurve', 'J-Kurve'],
    ['Der Break-even kommt spät.', 'break-even', 'Break-even'],
    ['Das Yale-Modell rechnet einfach.', 'yale-modell', 'Yale-Modell'],
    ['Viele Ausschüttungen fliessen.', 'distribution', 'Ausschüttungen'],
    ['Der European Waterfall schützt die LPs.', 'european-american', 'European Waterfall'],
    ['European vs. American Waterfall', 'european-american', 'European'],
    ['Der Waterfall hat vier Stufen.', 'waterfall', 'Waterfall'],
    ['Die Hurdle Rate gilt für alle.', 'hurdle', 'Hurdle Rate'],
    ['Die Vorzugsrendite kommt zuerst.', 'hurdle', 'Vorzugsrendite'],
    ['Der Catch-up folgt danach.', 'catch-up', 'Catch-up'],
    ['Er bekommt Carried Interest.', 'carry', 'Carried Interest'],
    ['Der Weg von brutto zu netto.', 'brutto-netto', 'brutto zu netto'],
    ['Ein Leveraged Buyout mit viel Hebel.', 'lbo', 'Leveraged Buyout'],
    ['Ein Leveraged Buyout mit viel Hebel.', 'leverage', 'Hebel'],
    ['Der Buyout-Fonds kauft.', 'buyout', 'Buyout'],
    ['Ein Secondary Buyout folgt.', 'secondary-buyout', 'Secondary Buyout'],
    ['Reine Multiple Expansion.', 'multiple', 'Multiple Expansion'],
    ['Der Exit gelingt.', 'exit', 'Exit'],
    ['Nach dem Börsengang sinkt der Anteil.', 'ipo', 'Börsengang'],
    ['Ein Private-Equity-Fonds investiert.', 'private-equity', 'Private-Equity'],
    ['Venture und Growth im Vergleich.', 'venture-capital', 'Venture'],
    ['Venture und Growth im Vergleich.', 'growth-equity', 'Growth'],
    ['Von Core bis Opportunistic.', 'core', 'Core'],
    ['Von Core bis Opportunistic.', 'opportunistic', 'Opportunistic'],
    ['Core-Plus-Strategien sind beliebt.', 'core-plus', 'Core-Plus'],
    ['Ein Core+ Fonds.', 'core-plus', 'Core+'],
    ['Ein Greenfield-Projekt.', 'brownfield-greenfield', 'Greenfield'],
    ['Die Konzessionen laufen aus.', 'konzession', 'Konzessionen'],
    ['Senior heisst nicht sicher.', 'senior-secured', 'Senior'],
    ['Ein Senior-Secured-Kredit.', 'senior-secured', 'Senior-Secured'],
    ['Der Second-Lien-Gläubiger verliert.', 'second-lien', 'Second-Lien'],
    ['Die Unitranche ersetzt zwei Kredite.', 'unitranche', 'Unitranche'],
    ['Maintenance Covenants werden geprüft.', 'covenant', 'Maintenance Covenants'],
    ['Ein Covenant-lite-Kredit.', 'cov-lite', 'Covenant-lite'],
    ['Der PIK-Zins wächst.', 'pik', 'PIK'],
    ['Der erwartete Verlust sinkt.', 'expected-loss', 'erwartete Verlust'],
    ['Die Ausfallwahrscheinlichkeit steigt.', 'pd', 'Ausfallwahrscheinlichkeit'],
    ['Ein Amend & Extend kauft Zeit.', 'amend-extend', 'Amend & Extend'],
    ['Der Basiszins steigt.', 'basiszins', 'Basiszins'],
    ['Der Continuation Fund übernimmt die Firma.', 'continuation-fund', 'Continuation Fund'],
    ['LP-led Secondaries sind häufig.', 'gp-led', 'LP-led'],
    ['LP-led Secondaries sind häufig.', 'secondaries', 'Secondaries'],
    ['Ein semi-liquider Fonds mit Gate.', 'semi-liquid', 'semi-liquider Fonds'],
    ['Ein semi-liquider Fonds mit Gate.', 'gate', 'Gate'],
    ['Der Gate-Simulator zeigt es.', 'gate', 'Gate'],
    ['Die Rücknahmen sind begrenzt.', 'ruecknahme', 'Rücknahmen'],
    ['Die Liquiditätsreserve schrumpft.', 'liquiditaetsreserve', 'Liquiditätsreserve'],
    ['Ein ELTIF für Privatanleger.', 'eltif', 'ELTIF'],
    ['Ein Interval-Fonds kauft zurück.', 'interval-fund', 'Interval-Fonds'],
    ['Der Denominator-Effekt bremst.', 'denominator', 'Denominator-Effekt'],
    ['Die Due Diligence dauert.', 'due-diligence', 'Due Diligence'],
    ['Der Track-Record zählt.', 'track-record', 'Track-Record'],
    ['Viel Dry Powder wartet.', 'dry-powder', 'Dry Powder'],
    ['Die Key-Person-Klausel greift.', 'key-person', 'Key-Person-Klausel'],
    ['Eine MFN-Klausel im Side Letter.', 'side-letter', 'MFN-Klausel'],
    ['Er kam beim First Close dazu.', 'closing', 'First Close'],
    ['Das Co-Investment ist gebührenfrei.', 'co-investment', 'Co-Investment'],
    ['Ein Feeder-Fonds bündelt.', 'feeder', 'Feeder-Fonds'],
    ['Ein Closed-End-Fonds läuft aus.', 'closed-end', 'Closed-End-Fonds'],
    ['Die Kapitalstruktur im Stack.', 'kapitalstruktur', 'Kapitalstruktur'],
    ['Die Subscription Lines verschieben die Calls.', 'subscription-line', 'Subscription Lines'],
    // terms added from the module texts (sentences taken from or close to the modules)
    ['Die LPs haben das LP Advisory Committee (LPAC).', 'lpac', 'LP Advisory Committee'],
    ['- LPAC: Der Beirat der LPs genehmigt.', 'lpac', 'LPAC'],
    ['Was noch nicht abgerufen ist, heisst offene Zusage.', 'offene-zusage', 'offene Zusage'],
    ['Zählt man alle offenen Zusagen zusammen.', 'offene-zusage', 'offenen Zusagen'],
    ['Die Folgen eines Zahlungsausfalls (Default) sind hart.', 'lp-default', 'Zahlungsausfalls'],
    ['Der Zahlungsausfall eines LP ist selten.', 'lp-default', 'Zahlungsausfall eines LP'],
    ['Hier liegt der Tiefpunkt der Kurve.', 'tiefpunkt', 'Tiefpunkt'],
    ['Fondsberichte zeigen eine Interim-IRR.', 'interim-irr', 'Interim-IRR'],
    ['Man rechnet mit Nettoschulden: Schulden minus Bargeld.', 'nettoschulden', 'Nettoschulden'],
    ['Kleinere Firmen derselben Branche, die Add-ons.', 'add-on', 'Add-ons'],
    ['Professionalisieren und Zukäufe.', 'add-on', 'Zukäufe'],
    ['Der Dual Track treibt den Preis.', 'dual-track', 'Dual Track'],
    ['Etwa ein Sperrkonto (Escrow) für den Carry.', 'escrow', 'Sperrkonto'],
    ['Dein eingezahltes Kapital, das Paid-in.', 'paid-in', 'eingezahltes Kapital'],
    ['Ausschüttungen geteilt durch Paid-in.', 'paid-in', 'Paid-in'],
    ['Die IRR ist eine geldgewichtete Rendite.', 'geld-zeitgewichtet', 'geldgewichtete Rendite'],
    ['Die andere ist zeitgewichtet.', 'geld-zeitgewichtet', 'zeitgewichtet'],
    ['Die Persistenz der Renditen.', 'persistenz', 'Persistenz'],
    ['Die Branche nennt das Potenzgesetz (Power Law).', 'potenzgesetz', 'Potenzgesetz'],
    ['Die Pre-Money-Bewertung steigt.', 'pre-post-money', 'Pre-Money-Bewertung'],
    ['Danach ist die Firma mehr wert (Post-Money).', 'pre-post-money', 'Post-Money'],
    ['Diesen Effekt nennt man Verwässerung.', 'verwaesserung', 'Verwässerung'],
    [
      'Vorzugsaktien mit Liquidation Preference.',
      'liquidation-preference',
      'Liquidation Preference',
    ],
    ['Die erlaubte Rendite (Regulated Asset Base).', 'rab', 'Regulated Asset Base'],
    [
      'Syndizierter Bankkredit oder Direct Lending',
      'syndizierter-kredit',
      'Syndizierter Bankkredit',
    ],
    ['Die Firma übernehmen (Loan-to-Own).', 'loan-to-own', 'Loan-to-Own'],
    ['Verkaufen oder mitgehen (Roll-over).', 'roll-over', 'Roll-over'],
    ['Ein Lead Investor verhandelt den Preis.', 'lead-investor', 'Lead Investor'],
    ['Kein leeres Versprechen (Blind Pool).', 'blind-pool', 'Blind Pool'],
    ['Nicht kotierter REIT', 'reit', 'Nicht kotierter REIT'],
    ['Tender-Offer-Fonds', 'tender-offer-fund', 'Tender-Offer-Fonds'],
    ['Das ist dein Illiquiditätsbudget.', 'illiquiditaetsbudget', 'Illiquiditätsbudget'],
    ['Ein separates Team prüft Operations.', 'operational-due-diligence', 'Operations'],
    ['Eine Red Flag in der Prüfung.', 'red-flag', 'Red Flag'],
    ['DPI (Distributions to Paid-in)', 'dpi', 'DPI'],
    ['In USD meist SOFR, in CHF SARON.', 'basiszins', 'SOFR'],
    ['Der Verlust bei Ausfall (LGD).', 'lgd', 'Verlust bei Ausfall'],
    ['Jeder Abruf kommt als Capital Call Notice.', 'capital-call', 'Abruf'],
    ['Er kommt als Capital Call Notice.', 'capital-call', 'Capital Call Notice'],
    ['Dieser Abschlag heisst Original Issue Discount (OID).', 'oid', 'Original Issue Discount'],
  ];

  it('links the expected term in positive examples', () => {
    const covered = new Set(POSITIVE.map(([, id]) => id));
    expect(covered.size).toBeGreaterThanOrEqual(25);
    for (const [text, id, linked] of POSITIVE) {
      expect(links(text), `«${text}»`).toContainEqual([id, linked]);
    }
  });

  // [text, id that must NOT be linked]
  const NEGATIVE: Array<[string, string]> = [
    ['Ein Recall der Ware.', 'capital-call'],
    ['Das GPS-Gerät im Auto.', 'gp'],
    ['Ein GP-led Deal.', 'gp'],
    ['Ein LP-led Deal.', 'lp'],
    ['Die Gesellschaft hat ein LPAC.', 'lp'],
    ['Ein Joint Venture zweier Konzerne.', 'venture-capital'],
    ['Der Core-Satellite-Ansatz.', 'core'],
    ['Eine Core-Plus-Strategie.', 'core'],
    ['Ein Leveraged Buyout.', 'leverage'],
    ['Ein Leveraged Buyout.', 'buyout'],
    ['Ein Management-Buyout.', 'buyout'],
    ['Ein Secondary Buyout.', 'buyout'],
    ['Ein Secondary Buyout.', 'secondaries'],
    ['Die NAVIGATION oben.', 'nav'],
    ['Das PDF-Dokument.', 'pd'],
    ['Overcommitment hilft.', 'zusage'],
    ['Das GP Commitment.', 'zusage'],
    ['Das Commitment Pacing.', 'zusage'],
    ['Die Rücknahmebeschränkung greift.', 'ruecknahme'],
    ['Ein Rücknahmeabschlag fällt an.', 'nav-abschlag'],
    ['Ein Gatekeeper prüft.', 'gate'],
    ['Ein Spreadsheet hilft.', 'spread'],
    ['Die Exitstrategie.', 'exit'],
    ['Das Exit-Multiple sinkt.', 'exit'],
    ['Ein Covenant-lite-Kredit.', 'covenant'],
    ['Die Senioren sparen.', 'senior-secured'],
    ['European Long-Term Investment Fund', 'european-american'],
    ['Die Limited Partnership.', 'lp'],
    ['Die Fondsabrufrate.', 'capital-call'],
    ['Die Infrastrukturkosten.', 'infrastruktur'],
    ['Die Netto-IRR.', 'brutto-netto'],
    ['Der Zahlungsausfall eines Kreditnehmers.', 'lp-default'],
    ['Die Probability of Default steigt.', 'lp-default'],
    ['Die offene Frage bleibt.', 'offene-zusage'],
    ['Die Interim-IRR des Fonds.', 'irr'],
    ['Ein Nicht kotierter REIT.', 'kotiert'],
    ['Die Real Estate Investment Trusts.', 'real-estate'],
    ['Die Operational Due Diligence.', 'due-diligence'],
    ['Die Distributions to Paid-in.', 'paid-in'],
    ['Die Zielquote ohne Zukaufen.', 'add-on'],
    ['Er kann zukaufen.', 'add-on'],
    ['Die Rollen im Fonds.', 'roll-over'],
    ['Ein Escrowagent.', 'escrow'],
    ['Die Tiefpunkte der Börse.', 'j-kurve'],
    ['Die LP Advisory Committee tagt.', 'lp'],
  ];

  it('does not link in negative examples', () => {
    for (const [text, id] of NEGATIVE) {
      expect(linkedIds(text), `«${text}»`).not.toContain(id);
    }
  });

  it('lets the more specific term win when two regexes overlap', () => {
    const cases: Array<[string, string, string]> = [
      ['GP Commitment', 'gp-commitment', 'gp'],
      ['NAV-Abschlag', 'nav-abschlag', 'nav'],
      ['Commitment Pacing', 'commitment-pacing', 'zusage'],
      ['Covenant-lite', 'cov-lite', 'covenant'],
      ['Core-Plus', 'core-plus', 'core'],
      ['European Waterfall', 'european-american', 'waterfall'],
      ['Management Fee Offset', 'fee-offset', 'management-fee'],
      ['Limited Partnership Agreement', 'fondsvertrag', 'limited-partnership'],
      ['Leveraged Buyout', 'lbo', 'buyout'],
      ['Secondary Buyout', 'secondary-buyout', 'buyout'],
      ['Rücknahmebeschränkung', 'gate', 'ruecknahme'],
      ['LP Advisory Committee', 'lpac', 'lp'],
      ['offene Zusage', 'offene-zusage', 'zusage'],
      ['Interim-IRR', 'interim-irr', 'irr'],
      ['Nicht kotierter REIT', 'reit', 'kotiert'],
      ['Real Estate Investment Trust', 'reit', 'real-estate'],
      ['Operational Due Diligence', 'operational-due-diligence', 'due-diligence'],
      ['Distributions to Paid-in', 'dpi', 'paid-in'],
      ['Zahlungsausfall eines LP', 'lp-default', 'lp'],
    ];
    for (const [text, winner, loser] of cases) {
      const segs = links(text);
      expect(segs[0], text).toEqual([winner, text]);
      expect(
        segs.map(([id]) => id),
        text,
      ).not.toContain(loser);
    }
  });

  it('links each term only once per section, also across alternative spellings', () => {
    const used = new Set<string>();
    linkSegments('Der Capital Call kommt.', terms, used);
    const second = linkSegments('Noch ein Abruf.', terms, used);
    expect(second.some((s) => s.id === 'capital-call')).toBe(false);
  });
});
