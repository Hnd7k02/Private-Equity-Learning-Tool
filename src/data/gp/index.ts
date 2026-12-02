/**
 * GP-Atlas data access (§9). The JSON files are copies of docs/input/ with typographic
 * normalisation only (no-break space before %, DECISIONS D-18); tests/unit/gp-data.test.ts
 * checks the schema and the cross references.
 */
import atlasJson from './gp-atlas.json';
import quizJson from './gp-quiz.json';
import researchJson from './research.json';
import type { AtlasData, Gp, GpQuizQuestion, GpResearch } from './types';

const INPUT = atlasJson as unknown as AtlasData;
export const RESEARCH = researchJson as unknown as GpResearch;

/** Input data with the research results merged in (newest AuM, flagship, products). */
function merge(g: Gp): Gp {
  const r = RESEARCH[g.id];
  if (!r) return g;
  return {
    ...g,
    aum: r.aum ? { ...g.aum, ...r.aum } : g.aum,
    flagship: r.flagship ?? g.flagship ?? null,
    products: r.products ?? g.products ?? [],
  };
}

export const ATLAS: AtlasData = { ...INPUT, gps: INPUT.gps.map(merge) };
export const GPS: Gp[] = ATLAS.gps;
export const GP_QUIZ = quizJson as unknown as GpQuizQuestion[];

export function getGp(id: string): Gp {
  const g = GPS.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown GP: ${id}`);
  return g;
}

export * from './types';
