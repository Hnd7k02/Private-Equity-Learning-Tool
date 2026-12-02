import { tr, type L10n, type Lang } from '@/i18n/types';

/**
 * Quiz model (§11, docs/CONTENT_GUIDE.md «Quiz»). Every option has an explanation, also the
 * wrong ones («Warum nicht»). Number questions take their options from the calculation core
 * (formatted with src/lib/format.ts) and say so in `numeric`.
 */
export interface QuizOption {
  label: L10n;
  /** Explanation shown after answering, for this option. */
  explain: L10n;
  /** Render the label in the mono font (numbers). */
  mono?: boolean;
}

export interface QuizQuestion {
  id: string;
  prompt: L10n;
  /** 3 or 4 options. */
  options: QuizOption[];
  /** Index of the correct option. */
  correct: number;
  /** Kind of question (single choice, number from the core, «what happens if …»). */
  kind?: 'choice' | 'number' | 'whatif';
  /** For number questions: the exact value from the core and the tolerance of the options. */
  numeric?: { value: number; tolerance: number };
}

export interface ModuleQuiz {
  slug: string;
  /** Exactly four graded questions for the quiz page (passed from 3 of 4). */
  quiz: [QuizQuestion, QuizQuestion, QuizQuestion, QuizQuestion];
  /** One ungraded «Kurzer Check» question at the end of each section. */
  checks: Record<'1' | '2' | '3' | '4', QuizQuestion>;
}

export type QuizView = {
  id: string;
  prompt: string;
  options: { label: string; explain: string; mono: boolean }[];
  correct: number;
};

/** Resolves a question to one language (props for the Quiz island). */
export function viewQuestion(q: QuizQuestion, lang: Lang = 'de'): QuizView {
  return {
    id: q.id,
    prompt: tr(q.prompt, lang),
    options: q.options.map((o) => ({
      label: tr(o.label, lang),
      explain: tr(o.explain, lang),
      mono: !!o.mono,
    })),
    correct: q.correct,
  };
}
