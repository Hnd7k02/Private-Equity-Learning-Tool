/**
 * GP-Atlas data access (§9). The JSON files are copies of docs/input/ with typographic
 * normalisation only (no-break space before %, DECISIONS D-18); tests/unit/gp-data.test.ts
 * checks the schema and the cross references.
 */
import atlasJson from './gp-atlas.json';
import quizJson from './gp-quiz.json';
import type { AtlasData, Gp, GpQuizQuestion } from './types';

export const ATLAS = atlasJson as unknown as AtlasData;
export const GPS: Gp[] = ATLAS.gps;
export const GP_QUIZ = quizJson as unknown as GpQuizQuestion[];

export function getGp(id: string): Gp {
  const g = GPS.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown GP: ${id}`);
  return g;
}

export * from './types';
