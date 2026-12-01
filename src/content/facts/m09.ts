/**
 * Sourced facts of module 09 that are not in research.ts (tender-offer funds, SEC proposal,
 * ELTIF 2.0 details, L-QIF manager).
 * Sources: src/content/sources/m09.md and src/content/sources/markt.md.
 */
import type { FactTable } from './types';

export const facts: FactTable = {
  /** Tender-Offer-Fonds: Rückkauf nur, wenn der Fonds ihn anbietet (keine feste Politik). */
  'm09.tenderOffer': {
    de: 'nur, wenn der Fonds freiwillig ein Rückkaufangebot macht',
    source: 'sec-33-11444-2026',
    asOf: '2026-09-30',
  },
  /** Vorschlag der SEC, die Regeln für Interval-Fonds zu modernisieren. */
  'm09.intervalProposal': {
    de: 'Im September 2026',
    source: 'sec-33-11444-2026',
    asOf: '2026-09-30',
  },
  /** ELTIF 2.0: frühere Mindestanlage für Kleinanleger gestrichen. */
  'm09.eltif2Minimum': {
    de: 'die frühere Mindestanlage von EUR 10’000',
    source: 'eu-reg-2023-606-retail',
    asOf: '2024-01-10',
  },
  /** ELTIF 2.0: Rücknahmen während der Laufzeit mit Rücknahmepolitik und Mindesthaltedauer. */
  'm09.eltif2Redemption': {
    de: 'wenn der Fonds eine Rücknahmepolitik und eine Mindesthaltedauer festlegt',
    source: 'eu-reg-2023-606-retail',
    asOf: '2024-01-10',
  },
  /** L-QIF: der Fonds selbst ist nicht beaufsichtigt, sein Verwalter schon. */
  'm09.lqifManager': {
    de: 'ein Institut, das die FINMA beaufsichtigt',
    source: 'admin-ch-lqif-2024',
    asOf: '2024-03-01',
  },
};
