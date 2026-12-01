/**
 * Sourced facts of module 06 (Kennzahlen). Sources: kaplan-schoar-2005 in src/content/sources.md,
 * jfe-2017-pe-persistence in src/content/sources/m06.md. No performance of real funds.
 */
import type { FactTable } from './types';

export const facts: FactTable = {
  /** Origin of the KS-PME (published 2005). */
  'm06.ksStudy': {
    de: 'einer Fachstudie von 2005',
    source: 'kaplan-schoar-2005',
    asOf: '2005',
  },
  /** Abstract: substantial heterogeneity in returns across funds. */
  'm06.dispersion': {
    de: 'grosse Unterschiede zwischen einzelnen Fonds',
    source: 'kaplan-schoar-2005',
    asOf: '2005',
  },
  /** Abstract: returns persist strongly across subsequent funds of a partnership. */
  'm06.persistence': {
    de: 'Die Renditen eines GP hingen stark von einem Fonds zum nächsten zusammen',
    source: 'kaplan-schoar-2005',
    asOf: '2005',
  },
  /** Deal-level data of buyout funds: persistence has declined as the industry matured. */
  'm06.persistenceDecline': {
    de: 'deutlich abgenommen, je reifer und umkämpfter der Markt wurde',
    source: 'jfe-2017-pe-persistence',
    asOf: '2017',
  },
};
