/**
 * «Wer war's?» (§9): round picker and answer options. A round has 6 questions, 2 per difficulty
 * (easy, medium, hard, in that order), with as many different houses and categories as possible.
 * Each question gets 4 options: the solution, the typical mix-up (`notThis`) and two further
 * houses. Seeded with mulberry32, so a seed always gives the same round (tests, SSR).
 */
import type { GpQuizQuestion, QuizDifficulty } from '@/data/gp/types';
import { mulberry32, type Rng } from '@/lib/pm/rng';

export const DIFFICULTIES: QuizDifficulty[] = ['easy', 'medium', 'hard'];
export const ROUND_SIZE = 6;
export const OPTION_COUNT = 4;

/** Fisher–Yates shuffle of a copy. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Picks a round: per difficulty `perLevel` questions; each pick minimises a penalty for houses
 * and categories already in the round (house repeats weigh more), ties broken by the shuffled
 * order. Fewer questions of a difficulty than asked: takes what exists.
 */
export function pickRound(
  questions: readonly GpQuizQuestion[],
  seed: number,
  perLevel = ROUND_SIZE / DIFFICULTIES.length,
): GpQuizQuestion[] {
  const rng = mulberry32(seed);
  const pool = shuffle(questions, rng);
  const usedGp = new Map<string, number>();
  const usedCat = new Map<string, number>();
  const round: GpQuizQuestion[] = [];
  for (const level of DIFFICULTIES) {
    const candidates = pool.filter((q) => q.difficulty === level);
    for (let k = 0; k < perLevel && candidates.length; k++) {
      let bestIdx = 0;
      let bestScore = Number.POSITIVE_INFINITY;
      candidates.forEach((q, i) => {
        const score = (usedGp.get(q.gp) ?? 0) * 10 + (usedCat.get(q.category) ?? 0) * 3;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      });
      const [q] = candidates.splice(bestIdx, 1);
      round.push(q!);
      usedGp.set(q!.gp, (usedGp.get(q!.gp) ?? 0) + 1);
      usedCat.set(q!.category, (usedCat.get(q!.category) ?? 0) + 1);
    }
  }
  return round;
}

/**
 * Four options: solution, the typical mix-up and two more houses (different from both), shuffled.
 * The seed makes the order stable per question and round.
 */
export function optionsFor(
  q: Pick<GpQuizQuestion, 'gp' | 'notThis' | 'id'>,
  houses: readonly string[],
  seed: number,
  count = OPTION_COUNT,
): string[] {
  const rng = mulberry32(seed ^ hash(q.id));
  const base = [q.gp, q.notThis.gp].filter((x, i, a) => a.indexOf(x) === i);
  const rest = shuffle(
    houses.filter((h) => !base.includes(h)),
    rng,
  ).slice(0, Math.max(0, count - base.length));
  return shuffle([...base, ...rest], rng);
}

/** Small string hash (FNV-1a, 32 bit) to mix the question id into the option seed. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Distinct houses and categories of a round (shown in tests and the round summary). */
export function roundVariety(round: readonly GpQuizQuestion[]): {
  houses: number;
  categories: number;
} {
  return {
    houses: new Set(round.map((q) => q.gp)).size,
    categories: new Set(round.map((q) => q.category)).size,
  };
}

/** Score band for the end screen: 0–2 «start», 3–4 «good», 5–6 «expert». */
export function scoreBand(score: number, total: number): 'start' | 'good' | 'expert' {
  const r = total > 0 ? score / total : 0;
  if (r >= 5 / 6) return 'expert';
  if (r >= 0.5) return 'good';
  return 'start';
}
