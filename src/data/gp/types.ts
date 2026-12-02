/**
 * Types of the GP-Atlas data (docs/input/gp-atlas.json → src/data/gp/gp-atlas.json, D-06).
 * Data are input: shortened for display only, never rewritten (docs/input/README.md).
 */
export type AxisId = 'size' | 'spec' | 'fin' | 'them' | 'multi' | 'own';
export const AXIS_IDS: AxisId[] = ['size', 'spec', 'fin', 'them', 'multi', 'own'];

export interface Axis {
  id: AxisId;
  lo: string;
  hi: string;
  why: string;
}

/** ACQUIRED: the firm itself bought another manager (corporate M&A, not a fund holding; D-39). */
export type DealStatus = 'EXITED' | 'CLOSED' | 'IPO' | 'ANNOUNCED' | 'ACQUIRED';

export interface Deal {
  /** Company name. */
  n: string;
  /** Year and short description. */
  y: string;
  s: DealStatus;
}

export interface HeatCell {
  /** 0 Selective, 1 Active, 2 Strong, 3 Core Edge. */
  level: 0 | 1 | 2 | 3;
  evidence: string;
}

export interface Aum {
  display: string;
  metric: string;
  usdBn: number | null;
  note: string | null;
  source: string;
  asOf: string;
  metricDetail?: string | null;
  original?: string | null;
  fx?: string | null;
}

/** Full profiles have all seven fields, short profiles dna, sector and sweet. */
export interface Fields {
  dna: string;
  sector: string;
  sweet: string;
  strategies?: string;
  archetypes?: string;
  geo?: string;
  playbook?: string;
}

/** Flagship fund series (research, with source; D-06). */
export interface Flagship {
  series: string;
  lastFund?: string;
  sizeUsdBn?: number | null;
  sizeNote?: string;
  vintage?: number | null;
  sourceId: string;
  asOf: string;
}

/** Product for private investors (descriptive only, D-14). */
export interface WealthProduct {
  name: string;
  assetClass: string;
  structure: string;
  launched?: number | null;
  sourceId: string;
}

export interface Gp {
  id: string;
  abbr: string;
  name: string;
  fullProfile: boolean;
  region: string;
  regionLabel: string;
  segment: string;
  spec: string;
  founded: number;
  listing: { exchange: string; ticker: string } | null;
  aum: Aum;
  facts: string;
  pos: Record<AxisId, number>;
  fields: Fields;
  cue: string;
  watch: string[];
  deals: Deal[];
  heat: HeatCell[];
  research?: Record<string, string>;
  flagship?: Flagship | null;
  products?: WealthProduct[];
}

export interface AtlasMeta {
  asOf: string;
  origin: string;
  fxNote: string;
  positionsNote: string;
  heatLevels: [string, string, string, string];
  dealStatus: Record<DealStatus, string>;
}

export interface AtlasData {
  meta: AtlasMeta;
  axes: Axis[];
  sectors: string[];
  gps: Gp[];
}

export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export interface GpQuizQuestion {
  id: string;
  difficulty: QuizDifficulty;
  category: string;
  text: string;
  gp: string;
  deal: string;
  status: DealStatus;
  cues: string[];
  why: string;
  notThis: { gp: string; why: string };
}

/**
 * Research results per house (T-508): newest AuM, flagship series and products for private
 * investors, each with a source id from src/content/sources*.md. Merged over the input data in
 * src/data/gp/index.ts; the input files stay unchanged.
 */
export interface GpResearchEntry {
  aum?: Partial<Aum> & { usdBn: number; source: string; asOf: string; sourceId: string };
  flagship?: Flagship;
  products?: WealthProduct[];
  /** Ids of further sources used for this house. */
  sources?: string[];
}
export type GpResearch = Record<string, GpResearchEntry>;
