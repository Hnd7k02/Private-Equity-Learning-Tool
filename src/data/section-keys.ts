/**
 * Key numbers of each module section for the section rail («Kernzahlen», critique P1-A).
 * Only keys of the number registry (src/lib/nums), so every value comes from the calculation
 * core and matches the <Num> in the text. A tile whose number appears in the section text
 * marks it there on hover and focus; the others describe the example fund behind the section.
 * Sections about words, maps or sourced market facts have no tiles: the card is left out.
 * Test: tests/unit/section-keys.test.ts (keys exist, 2–3 tiles, labels without typed numbers).
 */
import type { L10n } from '@/i18n/types';

export interface SectionKeyNum {
  /** Key in src/lib/nums. */
  of: string;
  /** Short label above the value, no digits (numbers belong to the registry). */
  label: L10n;
}

const k = (of: string, de: string): SectionKeyNum => ({ of, label: { de } });

export const SECTION_KEY_NUMS: Record<string, SectionKeyNum[]> = {
  '01-landkarte/1': [
    k('ex.life', 'Laufzeit eines Fonds'),
    k('ex.investPeriod', 'Investitionsphase'),
  ],
  '01-landkarte/3': [
    k('ex.grossMoic', 'Brutto-Multiple'),
    k('ex.netTvpi', 'Netto für die LP (TVPI)'),
    k('ex.fees', 'Management Fees total'),
  ],
  '02-fondsstruktur/1': [
    k('ex.commitment', 'Zusage der LP'),
    k('ex.feeIp', 'Management Fee'),
    k('ex.carry', 'Carry des GP'),
  ],
  '02-fondsstruktur/2': [
    k('ex.lifeBase', 'Grundlaufzeit'),
    k('ex.feeIp', 'Fee in der Investitionsphase'),
    k('ex.carry', 'Carry'),
  ],
  '02-fondsstruktur/3': [
    k('ex.commitment', 'Zusage'),
    k('ex.calledBy5', 'Abgerufen in der Investitionsphase'),
    k('ex.feeIpAmount', 'Management Fee pro Jahr'),
  ],
  '02-fondsstruktur/4': [
    k('ex.fundSize', 'Fondsgrösse im Beispiel'),
    k('ex.commitment', 'Zusage der LP'),
  ],
  '03-j-kurve/1': [
    k('ex.troughYear', 'Tiefpunkt'),
    k('ex.breakEvenYear', 'Break-even'),
    k('ex.netTvpi', 'Netto-TVPI am Ende'),
  ],
  '03-j-kurve/2': [
    k('ex.trough', 'Tiefpunkt der J-Kurve'),
    k('m03.troughShare', 'Tiefpunkt in % der Zusage'),
    k('ex.breakEvenYear', 'Break-even'),
  ],
  '03-j-kurve/3': [
    k('ex.growth', 'NAV-Wachstum pro Jahr'),
    k('m03.lateTvpi', 'TVPI bei späten Exits'),
    k('m03.crisisBreakEven', 'Break-even in der Krise'),
  ],
  '03-j-kurve/4': [
    k('ex.irrYear2', 'Frühe Interim-IRR'),
    k('ex.netIrr', 'Netto-IRR am Ende'),
    k('ex.netTvpi', 'Netto-TVPI am Ende'),
  ],
  '04-buyout-lbo/1': [
    k('ex.ev0', 'Kaufpreis (Enterprise Value)'),
    k('ex.debt0', 'Davon Schulden'),
    k('ex.eq0', 'Davon Equity'),
  ],
  '04-buyout-lbo/2': [
    k('ex.leverage', 'Hebel (Debt / EBITDA)'),
    k('m04.lev5.up', 'Equity im Basisfall'),
    k('m04.lev5.down', 'Equity im Abschwung'),
  ],
  '04-buyout-lbo/3': [
    k('ex.lboMoic', 'MOIC der Equity'),
    k('ex.lboIrr', 'IRR der Equity'),
    k('m04.valueCreation', 'Wertsteigerung'),
  ],
  '04-buyout-lbo/4': [
    k('ex.holding', 'Haltedauer im Beispiel'),
    k('ex.exitMultiple', 'Exit-Multiple'),
  ],
  '05-waterfall/1': [
    k('ex.fees', 'Management Fees'),
    k('ex.carryTotal', 'Carry'),
    k('ex.netProfit', 'Nettogewinn der LP'),
  ],
  '05-waterfall/2': [
    k('m05.pref', 'Hurdle-Betrag'),
    k('m05.catchUp', 'Catch-up des GP'),
    k('m05.gpTotal', 'Carry total'),
  ],
  '05-waterfall/3': [
    k('m05.lpIrr', 'IRR der LP'),
    k('m05.hurdleMultiple', 'Hurdle gedeckt ab'),
    k('m05.fullCatchUpMultiple', 'Catch-up voll ab'),
  ],
  '05-waterfall/4': [
    k('m05.clawback', 'Clawback'),
    k('ex.grossMoic', 'Brutto-MOIC'),
    k('ex.netTvpi', 'Netto-TVPI'),
  ],
  '06-kennzahlen/1': [
    k('m06.multiple', 'Gleicher Multiple'),
    k('m06.irrShort', 'IRR bei kurzer Haltedauer'),
    k('m06.irrLong', 'IRR bei langer Haltedauer'),
  ],
  '06-kennzahlen/2': [
    k('m06.dpiEnd', 'DPI am Ende'),
    k('ex.netTvpi', 'TVPI am Ende'),
    k('ex.netIrr', 'Netto-IRR'),
  ],
  '06-kennzahlen/3': [
    k('ex.ksPme', 'KS-PME'),
    k('m06.directAlpha', 'Direct Alpha'),
    k('ex.indexRate', 'Rendite des Index'),
  ],
  '06-kennzahlen/4': [
    k('m06.slIrrWithout', 'IRR ohne Linie'),
    k('m06.slIrrWith', 'IRR mit Linie'),
    k('m06.slMoicWith', 'Multiple mit Linie'),
  ],
  '07-spektrum/1': [
    k('m07.vcMoic', 'Portfolio-Multiple'),
    k('m07.vc.top.share', 'Anteil des grössten Treffers'),
    k('m07.vcWithoutTop', 'Multiple ohne den Treffer'),
  ],
  '07-spektrum/2': [
    k('ex.equityShare', 'Equity-Anteil im Buyout'),
    k('ex.lboMoic', 'MOIC im Buyout'),
    k('ex.holding', 'Haltedauer'),
  ],
  '08-private-credit/1': [k('m08.coupon', 'Kupon im Beispiel'), k('m08.spread', 'Davon Spread')],
  '08-private-credit/2': [
    k('m08.cushion', 'Puffer unter Senior'),
    k('m08.uniCoupon', 'Kupon der Unitranche'),
    k('m08.mezzCoupon', 'Kupon der Mezzanine'),
  ],
  '08-private-credit/3': [
    k('m08.coupon', 'Kupon'),
    k('m08.el', 'Expected Loss'),
    k('m08.net', 'Netto-Rendite'),
  ],
  '08-private-credit/4': [
    k('m08.covLev', 'Covenant'),
    k('m08.headroom', 'Headroom'),
    k('m08.pikEnd', 'Schuld nach PIK'),
  ],
  '09-secondaries-evergreen/1': [
    k('m09.secPrice', 'Preis in % des NAV'),
    k('m09.buyerIrr', 'IRR des Käufers'),
    k('m09.sellerIrr', 'IRR des Verkäufers'),
  ],
  '09-secondaries-evergreen/2': [
    k('ex.lboMoic', 'MOIC des Deals'),
    k('m09.coLpMoic', 'MOIC über den Fonds'),
    k('m09.coLpIrr', 'IRR über den Fonds'),
  ],
  '09-secondaries-evergreen/3': [
    k('m09.gateCap', 'Gate pro Quartal'),
    k('m09.gateFill', 'Ausgezahlt in % der Anträge'),
    k('m09.gateQueue8', 'Warteschlange am Ende'),
  ],
  '10-portfolio/1': [
    k('m10.target', 'Zielquote'),
    k('m10.solveCommit', 'Zusage pro Jahr'),
    k('m10.solveExposure', 'Exposure im Spitzenjahr'),
  ],
  '10-portfolio/2': [
    k('m10.paceCommit', 'Zusage pro Jahr'),
    k('m10.paceNavPeak', 'Höchster NAV'),
    k('m10.planPeak', 'Höchste Quote'),
  ],
  '10-portfolio/3': [
    k('m10.denomBefore', 'Quote vorher'),
    k('m10.denomDrop', 'Börsenrückgang'),
    k('m10.denomAfter', 'Quote nachher'),
  ],
};

/** Key numbers of one section (empty when the section has none). */
export function sectionKeyNums(slug: string, section: string): SectionKeyNum[] {
  return SECTION_KEY_NUMS[`${slug}/${section}`] ?? [];
}

/**
 * Plain text of the <Takeaway> of an MDX section body (quiz result: the module's takeaways).
 * <Num of="…" /> is replaced by `num(key)`, Markdown emphasis and tags are dropped.
 */
export function takeawayText(body: string, num: (key: string) => string): string | null {
  const m = /<Takeaway>([\s\S]*?)<\/Takeaway>/.exec(body);
  if (!m) return null;
  const text = m[1]!
    .replace(/<Num\s+of="([^"]+)"[^>]*\/>/g, (_, key: string) => num(key))
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/\*\*|__|\*|_/g, '')
    // only ASCII whitespace: formatted numbers keep their no-break spaces
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();
  return text || null;
}
