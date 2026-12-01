/**
 * Sourced market and regulation facts from the research task (T-508 / P4). Every fact names a
 * source id from src/content/sources/markt.md; details, caveats and the fitting module section
 * are listed in docs/research/RESEARCH_NOTES.md. Forecasts carry «Prognose» in their id.
 */
import type { FactTable } from './types';

export const facts: FactTable = {
  // ── Modul 01 · Landkarte: Markt heute ────────────────────────────────────────────────
  /** PE, Private Credit, Real Estate, Infrastruktur und VC zusammen (Preqin-Daten). */
  'm01.pmAum': {
    de: 'über USD 18’000 Mrd.',
    source: 'cfa-rpc-2026-private-markets',
    asOf: '2025-09',
  },
  'm01.pmAum2003': {
    de: 'rund USD 1’000 Mrd.',
    source: 'cfa-rpc-2026-private-markets',
    asOf: '2003',
  },
  /** Anteil von Private Capital am gesamten verwalteten Vermögen (public und private). */
  'm01.pmShare2003': { de: '3.4 %', source: 'cfa-rpc-2026-private-markets', asOf: '2003' },
  'm01.pmShare2024': { de: '14.8 %', source: 'cfa-rpc-2026-private-markets', asOf: '2024' },
  /** Prognose für Ende 2031, veröffentlicht im Oktober 2026. */
  'm01.pmPrognose2031': {
    de: 'über USD 34’000 Mrd.',
    source: 'preqin-pm-2031',
    asOf: '2026-10',
  },
  /** Treemap-Quelle: AuM Ende 2023, Private Equity ohne Venture Capital. */
  'm01.peAum2023': { de: 'rund USD 5’800 Mrd.', source: 'preqin-foa-2029', asOf: '2023-12' },
  'm01.vcAum2023': { de: 'rund USD 1’850 Mrd.', source: 'preqin-foa-2029', asOf: '2023-12' },
  'm01.debtAum2023': { de: 'rund USD 1’500 Mrd.', source: 'preqin-foa-2029', asOf: '2023-12' },
  'm01.reAum2023': { de: 'rund USD 1’610 Mrd.', source: 'preqin-foa-2029', asOf: '2023-12' },
  'm01.infraAum2023': { de: 'rund USD 1’270 Mrd.', source: 'preqin-foa-2029', asOf: '2023-12' },
  /** Alternative Anlagen inkl. Hedge Funds (nicht nur Private Markets). */
  'm01.altsAum2023': { de: 'rund USD 16’800 Mrd.', source: 'preqin-foa-2029', asOf: '2023-12' },
  /** Globales Private-Equity-Dry-Powder (Auswertung von Preqin-Daten). */
  'm01.dryPowder': {
    de: 'USD 2’184 Mrd.',
    source: 'spgmi-dry-powder-2025-12',
    asOf: '2025-03-31',
  },
  'm01.dryPowderPeak': {
    de: 'USD 2’305 Mrd.',
    source: 'spgmi-dry-powder-2025-12',
    asOf: '2023-12',
  },
  /** Privatanleger: Anteil am weltweit verwalteten Vermögen vs. an den AuM alternativer Fonds. */
  'm01.wealthShareGlobal': {
    de: 'rund die Hälfte',
    source: 'bain-gper-2023-individuals',
    asOf: '2023',
  },
  'm01.wealthShareAlts': { de: '16 %', source: 'bain-gper-2023-individuals', asOf: '2023' },

  // ── Modul 04 · Buyout & LBO: Kaufpreis ───────────────────────────────────────────────
  /** Median-Kaufpreis-Multiple (EV/EBITDA) im Private Equity, global. */
  'm04.peMultiple2024': { de: '11.3×', source: 'mckinsey-gpmr-2026-pe', asOf: '2024' },
  'm04.peMultiple2025': { de: '11.8×', source: 'mckinsey-gpmr-2026-pe', asOf: '2025' },
  'm04.peDealValue2025': {
    de: 'USD 2’600 Mrd.',
    source: 'mckinsey-gpmr-2026-pe',
    asOf: '2025',
  },

  // ── Modul 08 · Private Credit: Kredite ohne Bank ─────────────────────────────────────
  /** Vermögen und zugesagtes Kapital, global. */
  'm08.creditAum': {
    de: 'rund USD 2’100 Mrd.',
    source: 'imf-blog-2024-private-credit',
    asOf: '2023-12',
  },
  'm08.creditPeManagers': {
    de: 'mehr als drei Viertel',
    source: 'imf-gfsr-2024-04-ch2',
    asOf: '2024-04',
  },
  'm08.creditPeSponsored': { de: 'rund 70 %', source: 'imf-gfsr-2024-04-ch2', asOf: '2024-04' },
  /** Prognose für 2030, veröffentlicht im Oktober 2025. */
  'm08.creditPrognose2030': { de: 'USD 4’500 Mrd.', source: 'preqin-pm-2030', asOf: '2025-10' },
  /** Prognose für Ende 2031, veröffentlicht im Oktober 2026 (neuer als die Prognose für 2030). */
  'm08.creditPrognose2031': {
    de: 'über USD 5’000 Mrd.',
    source: 'preqin-pm-2031',
    asOf: '2026-10',
  },
  /** Zusagen an Direct-Lending-Fonds 2025, rund doppelt so viel wie die nächste Strategie. */
  'm08.directLendingRaised2025': {
    de: 'rund USD 91 Mrd.',
    source: 'spgmi-pc-fundraising-2025',
    asOf: '2025',
  },

  // ── Modul 09 · Secondaries, Co-Invest & Evergreen ────────────────────────────────────
  'm09.secVolume2025': { de: 'USD 240 Mrd.', source: 'jefferies-gsmr-fy2025', asOf: '2025' },
  'm09.secLpLed2025': { de: 'rund USD 125 Mrd.', source: 'jefferies-gsmr-fy2025', asOf: '2025' },
  'm09.secGpLed2025': { de: 'USD 115 Mrd.', source: 'jefferies-gsmr-fy2025', asOf: '2025' },
  'm09.secGpLedShare2025': { de: '48 %', source: 'jefferies-gsmr-fy2025', asOf: '2025' },
  /** Dediziertes Secondary-Kapital (Dry Powder der Secondary-Käufer). */
  'm09.secCapital2025': { de: 'USD 327 Mrd.', source: 'jefferies-gsmr-fy2025', asOf: '2025-12' },
  'm09.secVolumeH1_2026': {
    de: 'USD 118 Mrd.',
    source: 'jefferies-gsmr-2026-07',
    asOf: '2026-06',
  },
  'm09.secGpLedH1_2026': { de: 'USD 62 Mrd.', source: 'jefferies-gsmr-2026-07', asOf: '2026-06' },
  'm09.secGpLedShareH1_2026': { de: '53 %', source: 'jefferies-gsmr-2026-07', asOf: '2026-06' },
  'm09.secLpLedH1_2026': { de: 'USD 56 Mrd.', source: 'jefferies-gsmr-2026-07', asOf: '2026-06' },
  'm09.eltifReg': { de: 'Verordnung (EU) 2015/760', source: 'eu-reg-2015-760', asOf: '2015-04-29' },
  'm09.eltifStart': { de: '9. Dezember 2015', source: 'eu-reg-2015-760', asOf: '2015-12-09' },
  'm09.eltif2Reg': {
    de: 'Verordnung (EU) 2023/606',
    source: 'eu-reg-2023-606',
    asOf: '2023-03-15',
  },
  'm09.eltif2Start': { de: '10. Januar 2024', source: 'eu-reg-2023-606', asOf: '2024-01-10' },
  'm09.ltafYear': { de: '2021', source: 'fca-ps21-14', asOf: '2021-10-25' },
  'm09.ltafDealing': {
    de: 'höchstens monatlich und mit mindestens 90 Tagen Kündigungsfrist',
    source: 'fca-ps21-14',
    asOf: '2021-10-25',
  },
  'm09.lqifStart': { de: '1. März 2024', source: 'admin-ch-lqif-2024', asOf: '2024-03-01' },
  'm09.lqifSupervision': {
    de: 'weder bewilligt noch beaufsichtigt',
    source: 'finma-lqif-2024',
    asOf: '2024-02-23',
  },
  'm09.intervalRepurchase': { de: '5 % bis 25 %', source: 'sec-ib-interval-funds' },
  'm09.intervalFrequency': {
    de: 'alle drei, sechs oder zwölf Monate',
    source: 'sec-ib-interval-funds',
  },
  /** Reales Gate-Beispiel einer Evergreen-Strategie (Liquidität, keine Performance). */
  'm09.gateExampleCap': {
    de: '5 % des NAV pro Quartal',
    source: 'swissinfo-evergreen-gate-2026',
    asOf: '2026-06',
  },
  'm09.gateExampleRequests': {
    de: 'geschätzt 9.8 %',
    source: 'swissinfo-evergreen-gate-2026',
    asOf: '2026-06',
  },

  /** Nicht kotierte BDCs: Verkauf der Anteile in der Regel nur über Rückkaufangebote. */
  'm09.bdcExit': {
    de: 'nur, wenn die BDC einen Rückkauf anbietet',
    source: 'sec-ib-nontraded-bdcs',
  },
  /** Nicht kotierte REITs: Rückkaufprogramme begrenzt und ohne Vorankündigung einstellbar. */
  'm09.reitRedemption': {
    de: 'meist stark begrenzt und können ohne Vorankündigung eingestellt werden',
    source: 'sec-ib-nontraded-reits',
    asOf: '2015-08-31',
  },

  // ── Modul 10 · Portfolio: Allokation ─────────────────────────────────────────────────
  /** US-Hochschul-Stiftungen, dollar-gewichteter Durchschnitt, Geschäftsjahr 2025. */
  'm10.endowPe': { de: '16.8 %', source: 'nacubo-ncse-2025', asOf: '2025-06' },
  'm10.endowVc': { de: '12.2 %', source: 'nacubo-ncse-2025', asOf: '2025-06' },
  'm10.endowCount': { de: '657', source: 'nacubo-ncse-2025', asOf: '2025-06' },
  /** Grösste US-Stiftungen: PE und VC zusammen. */
  'm10.largeEndowPeVc': { de: '29 %', source: 'cambridge-endowments-fy2025', asOf: '2025-06' },
};
