/**
 * Client script of module pages: stepper status from the stored progress, «section done» when
 * the end of a section has been visible (IntersectionObserver, §5), last visited section.
 * Without storage everything still works, only without memory.
 */
import {
  isQuizPassed,
  isSectionDone,
  loadProgress,
  markSection,
  onProgress,
  setLast,
  updateProgress,
  type ContentSection,
  type Progress,
} from '@/lib/progress';
import type { SectionKey } from '@/i18n/routes';

function applyStepper(p: Progress): void {
  document.querySelectorAll<HTMLElement>('[data-stepper]').forEach((root) => {
    const slug = root.dataset.slug ?? '';
    root.querySelectorAll<HTMLElement>('[data-step]').forEach((a) => {
      const key = a.dataset.step ?? '';
      const done =
        key === 'quiz' ? isQuizPassed(p, slug) : isSectionDone(p, slug, key as ContentSection);
      const current = a.getAttribute('aria-current') === 'step';
      a.dataset.state = current ? 'current' : done ? 'done' : 'open';
      const sr = a.querySelector('[data-step-sr]');
      if (sr) {
        const parts: string[] = [];
        if (current) parts.push(root.dataset.srCurrent ?? '');
        if (done) parts.push(root.dataset.srDone ?? '');
        const text = parts.length ? ` (${parts.join(', ')})` : '';
        if (sr.textContent !== text) sr.textContent = text;
      }
    });
  });
}

function wireSectionEnd(): void {
  const el = document.querySelector<HTMLElement>('[data-section-end]');
  const page = document.querySelector<HTMLElement>('[data-module-page]');
  if (page) {
    const slug = page.dataset.slug ?? '';
    const section = (page.dataset.section ?? '1') as SectionKey;
    updateProgress((p) => setLast(p, slug, section));
  }
  if (!el) return;
  const slug = el.dataset.slug ?? '';
  const section = (el.dataset.section ?? '1') as ContentSection;
  const chip = el.querySelector<HTMLElement>('[data-section-done]');
  const show = () => {
    el.dataset.done = 'true';
    if (chip) chip.hidden = false;
  };
  if (isSectionDone(loadProgress(), slug, section)) {
    show();
    return;
  }
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      updateProgress((p) => markSection(p, slug, section));
      show();
      observer.disconnect();
    },
    { threshold: 0 },
  );
  observer.observe(el);
}

export function initModulePage(): void {
  applyStepper(loadProgress());
  onProgress(applyStepper);
  wireSectionEnd();
}
