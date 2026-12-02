import { describe, expect, it } from 'vitest';
import { stripVerdict } from '@/components/islands/Quiz';
import { QUIZZES } from '@/content/quiz';

describe('quiz feedback text', () => {
  it('drops a verdict the card already shows and capitalises the rest', () => {
    expect(stripVerdict('Nein. Bei vollem Catch-up geht jeder Dollar an den GP.')).toBe(
      'Bei vollem Catch-up geht jeder Dollar an den GP.',
    );
    expect(stripVerdict('Richtig. Catch-up plus Split.')).toBe('Catch-up plus Split.');
    expect(stripVerdict('Fast: So viel hast du eingezahlt.')).toBe('So viel hast du eingezahlt.');
    expect(stripVerdict('Nein, im Gegenteil. Das Risiko steigt.')).toBe(
      'Im Gegenteil. Das Risiko steigt.',
    );
    expect(stripVerdict('Nicht ganz. Die TVPI ist DPI plus RVPI.')).toBe(
      'Die TVPI ist DPI plus RVPI.',
    );
  });

  it('keeps sentences that only start with such a word', () => {
    expect(stripVerdict('Fast alle LPs zahlen.')).toBe('Fast alle LPs zahlen.');
    expect(stripVerdict('Doch, das ist Private Credit.')).toBe('Doch, das ist Private Credit.');
    expect(stripVerdict('Nein')).toBe('Nein');
  });

  it('leaves no explanation of any quiz starting with a second verdict', () => {
    for (const q of Object.values(QUIZZES)) {
      const all = [...q.quiz, ...Object.values(q.checks)];
      for (const question of all)
        for (const o of question.options) {
          const text = stripVerdict(o.explain.de);
          expect(text, question.id).not.toMatch(/^(Nein|Richtig|Fast|Nicht ganz)\b[.:,]/);
        }
    }
  });
});
