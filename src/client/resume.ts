/** «Weiter, wo du warst» on the home page: fills the resume card from the stored progress. */
import { isSectionDone, loadProgress, resumeTarget, type ContentSection } from '@/lib/progress';

interface ResumeModule {
  slug: string;
  n: string;
  family: string;
  familyLabel: string;
  title: string;
  lead: string;
  sections: { key: string; label: string; href: string }[];
}

export function initResume(): void {
  const card = document.querySelector<HTMLElement>('[data-resume]');
  const dataEl = document.getElementById('resume-data');
  if (!card || !dataEl?.textContent) return;
  const data = JSON.parse(dataEl.textContent) as {
    modules: ResumeModule[];
    labels: Record<string, string>;
  };
  const p = loadProgress();
  const target = resumeTarget(p);
  const m = data.modules.find((x) => x.slug === target.slug);
  if (!m) return;
  const set = (sel: string, text: string) => {
    const el = card.querySelector(sel);
    if (el) el.textContent = text;
  };
  card.dataset.family = m.family;
  set('[data-resume-label]', target.started ? data.labels.label! : data.labels.start!);
  set('[data-resume-chip]', `${m.n} · ${m.familyLabel}`);
  set('[data-resume-title]', m.title);
  set('[data-resume-lead]', m.lead);
  const list = card.querySelector('[data-resume-sections]');
  if (list) {
    list.replaceChildren(
      ...m.sections.map((s) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = s.href;
        a.textContent = s.label;
        if (s.key !== 'quiz' && isSectionDone(p, m.slug, s.key as ContentSection))
          a.dataset.done = 'true';
        if (s.key === target.section) a.dataset.next = 'true';
        li.append(a);
        return li;
      }),
    );
  }
  const cta = card.querySelector<HTMLAnchorElement>('[data-resume-cta]');
  const next = m.sections.find((s) => s.key === target.section);
  if (cta && next) {
    cta.href = next.href;
    const span = cta.querySelector('span');
    if (span) span.textContent = target.started ? data.labels.cta! : data.labels.ctaStart!;
  }
}
