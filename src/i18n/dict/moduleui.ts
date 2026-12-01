import { defineDict } from '../types';

/** Strings of the module pages (stepper, section end, pager). */
export const moduleui = defineDict({
  de: {
    'stepper.done': 'erledigt',
    'stepper.current': 'aktueller Abschnitt',
    'end.done': 'Abschnitt erledigt',
    'end.label': 'Ende des Abschnitts',
    'pager.prev': 'Zurück',
    'pager.next': 'Weiter',
    'pager.quiz': 'Zum Quiz',
    'pager.nextModule': 'Nächstes Modul: {n} {title}',
    'pager.toPath': 'Zurück zum Lernpfad',
    'quiz.lead':
      'Vier Fragen zum ganzen Modul. Ab drei richtigen Antworten ist das Modul erledigt.',
    'atlas.title': 'Im GP-Atlas',
  },
  en: {
    'stepper.done': 'done',
    'stepper.current': 'current section',
    'end.done': 'Section done',
    'end.label': 'End of section',
    'pager.prev': 'Back',
    'pager.next': 'Next',
    'pager.quiz': 'To the quiz',
    'pager.nextModule': 'Next module: {n} {title}',
    'pager.toPath': 'Back to the learning path',
    'quiz.lead': 'Four questions on the whole module. Three correct answers complete it.',
    'atlas.title': 'In the GP atlas',
  },
});
