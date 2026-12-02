/**
 * What the home page shows of the learning progress (Phase D): the meter (percent, modules, steps,
 * where to continue), the state of every section chip of a module and the journey along the
 * J-curve (which segments are walked, which station is «Du bist hier»). Pure, on top of
 * src/lib/progress.ts.
 */
import { PROGRESS_UNITS } from '@/data/modules';
import {
  CONTENT_SECTIONS,
  isQuizPassed,
  isSectionDone,
  moduleUnits,
  resumeTarget,
  type Progress,
} from '@/lib/progress';
import type { SectionKey } from '@/i18n/routes';

export interface ProgressSummary {
  started: boolean;
  percent: number;
  units: number;
  totalUnits: number;
  doneModules: number;
  /** Where «Weiter» leads: the module and its first open unit. */
  next: { slug: string; section: SectionKey };
}

export function progressSummary(p: Progress, slugs: readonly string[]): ProgressSummary {
  let units = 0;
  let done = 0;
  for (const s of slugs) {
    units += moduleUnits(p, s);
    if (isQuizPassed(p, s)) done += 1;
  }
  const target = resumeTarget(p);
  return {
    started: target.started,
    percent: Math.round((units / PROGRESS_UNITS) * 100),
    units,
    totalUnits: PROGRESS_UNITS,
    doneModules: done,
    next: { slug: target.slug, section: target.section },
  };
}

export type ChipState = 'done' | 'next' | 'open';

/** State of the 4 section chips and the quiz chip of one module, plus its first open unit. */
export function moduleChips(
  p: Progress,
  slug: string,
): { sections: ChipState[]; quiz: ChipState; next: SectionKey } {
  let next: SectionKey | null = null;
  const sections = CONTENT_SECTIONS.map((s): ChipState => {
    if (isSectionDone(p, slug, s)) return 'done';
    if (next === null) {
      next = s;
      return 'next';
    }
    return 'open';
  });
  const passed = isQuizPassed(p, slug);
  let quiz: ChipState = passed ? 'done' : 'open';
  if (next === null && !passed) {
    next = 'quiz';
    quiz = 'next';
  }
  return { sections, quiz, next: next ?? '1' };
}

export type SegmentState = 'walked' | 'half' | 'ahead';

/**
 * Journey along the path: index of the «Du bist hier» station (or null before any progress) and
 * the state of the segment that leads into each station (index 0 has none).
 */
export function journey(
  p: Progress,
  slugs: readonly string[],
): { here: number | null; segments: SegmentState[] } {
  const s = progressSummary(p, slugs);
  if (!s.started) return { here: null, segments: slugs.map(() => 'walked') };
  const here = Math.max(0, slugs.indexOf(s.next.slug));
  return {
    here,
    segments: slugs.map((slug, i) =>
      i === here ? 'half' : i < here || isQuizPassed(p, slug) ? 'walked' : 'ahead',
    ),
  };
}

/** Hours as text with fractions: 150 min → «2½», 165 → «2¾», 180 → «3». */
export function hoursText(minutes: number): string {
  const q = Math.round((minutes / 60) * 4);
  const whole = Math.floor(q / 4);
  const frac = ['', '¼', '½', '¾'][q % 4]!;
  return whole === 0 && frac ? frac : `${whole}${frac}`;
}
