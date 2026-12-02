/**
 * Lab registry (docs/MASTER_PROMPT.md §8). Nine labs on the dark stage, each also reachable in
 * full width under /labore/{id}/. The Fund-Zeitraffer (§8.1) and the Landkarte (§8.12) are
 * light figures and listed separately.
 */
import type { Family } from './modules';
import type { L10n } from '@/i18n/types';

export interface LabDef {
  id: string;
  /** Spec section in docs/MASTER_PROMPT.md. */
  spec: string;
  /** Module slug and section where the lab lives. */
  module: string;
  section: '1' | '2' | '3' | '4';
  family: Family;
  title: L10n;
  /** Short tagline for tiles (mono, upper case in the UI). */
  tag: L10n;
  /** One-sentence description. */
  lead: L10n;
  /** Mini graphic on the home page tile. */
  mini:
    | 'jcurve'
    | 'bridge'
    | 'waterfall'
    | 'sparkline'
    | 'stack'
    | 'gate'
    | 'pacing'
    | 'map'
    | 'schema';
  /** Dark stage (true for all labs) or light figure. */
  dark: boolean;
}

export const LABS: LabDef[] = [
  {
    id: 'fondsstruktur',
    spec: '8.10',
    module: '02-fondsstruktur',
    section: '2',
    family: 'mechanik',
    title: { de: 'Struktur-Schema' },
    tag: { de: 'LP, GP, Geldflüsse' },
    lead: {
      de: 'LPs, Fonds, Management Company und Portfoliofirmen: die Geldflüsse Schritt für Schritt.',
    },
    mini: 'schema',
    dark: true,
  },
  {
    id: 'j-kurve',
    spec: '8.2',
    module: '03-j-kurve',
    section: '3',
    family: 'mechanik',
    title: { de: 'J-Kurven-Labor' },
    tag: { de: 'Abrufe, Exits, NAV' },
    lead: {
      de: 'Abruftempo, Ausschüttungsprofil, Wertzuwachs und Gebühren verstellen und sehen, wie tief und wie lang die J-Kurve wird.',
    },
    mini: 'jcurve',
    dark: true,
  },
  {
    id: 'lbo',
    spec: '8.3',
    module: '04-buyout-lbo',
    section: '3',
    family: 'rendite',
    title: { de: 'LBO-Labor' },
    tag: { de: 'Value-Creation-Bridge' },
    lead: {
      de: 'Woher die Rendite eines Buyouts kommt: EBITDA-Wachstum, Multiple und Entschuldung. Dreh an den Reglern.',
    },
    mini: 'bridge',
    dark: true,
  },
  {
    id: 'waterfall',
    spec: '8.4',
    module: '05-waterfall',
    section: '3',
    family: 'rendite',
    title: { de: 'Waterfall-Rechner' },
    tag: { de: 'Hurdle, Catch-up, Carry' },
    lead: {
      de: 'Vier Stufen, Stufe für Stufe gefüllt: was die Investoren erhalten und was der GP als Carry bekommt.',
    },
    mini: 'waterfall',
    dark: true,
  },
  {
    id: 'kennzahlen',
    spec: '8.5',
    module: '06-kennzahlen',
    section: '3',
    family: 'rendite',
    title: { de: 'Kennzahlen-Labor' },
    tag: { de: 'IRR, TVPI, PME' },
    lead: { de: 'Timing, DPI · RVPI · TVPI, PME und Subscription Line in vier Tabs.' },
    mini: 'sparkline',
    dark: true,
  },
  {
    id: 'risiko-rendite',
    spec: '8.9',
    module: '07-spektrum',
    section: '4',
    family: 'strategien',
    title: { de: 'Risiko-Rendite-Karte' },
    tag: { de: 'Strategien im Vergleich' },
    lead: {
      de: 'Venture bis Infrastruktur auf zwei Achsen: Illiquidität und Renditeziel. Antippen öffnet den Steckbrief.',
    },
    mini: 'map',
    dark: true,
  },
  {
    id: 'kapitalstruktur',
    spec: '8.6',
    module: '08-private-credit',
    section: '2',
    family: 'strategien',
    title: { de: 'Kapitalstruktur-Stack' },
    tag: { de: 'Senior, Mezzanine, Equity' },
    lead: {
      de: 'Wer zuerst verliert: Der Rückgang des Unternehmenswerts frisst sich von oben durch den Stack.',
    },
    mini: 'stack',
    dark: true,
  },
  {
    id: 'evergreen',
    spec: '8.7',
    module: '09-secondaries-evergreen',
    section: '3',
    family: 'strategien',
    title: { de: 'Gate-Simulator und Secondary-Rechner' },
    tag: { de: 'Gates und Secondaries' },
    lead: {
      de: 'Rücknahmeanträge, Gate und Warteschlange über mehrere Quartale; dazu der Secondary-Rechner.',
    },
    mini: 'gate',
    dark: true,
  },
  {
    id: 'pacing',
    spec: '8.8',
    module: '10-portfolio',
    section: '2',
    family: 'praxis',
    title: { de: 'Pacing-Planer' },
    tag: { de: 'Zusagen, NAV, Zielquote' },
    lead: { de: 'Jährliche Zusagen, Jahrgänge als gestapelte Flächen und der Denominator-Effekt.' },
    mini: 'pacing',
    dark: true,
  },
];

export function getLab(id: string): LabDef {
  const l = LABS.find((x) => x.id === id);
  if (!l) throw new Error(`Unknown lab: ${id}`);
  return l;
}
