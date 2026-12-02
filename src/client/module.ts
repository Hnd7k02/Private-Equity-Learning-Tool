/**
 * Client script of module pages: stepper and rail status from the stored progress, «section
 * done» when the end of a section has been visible (IntersectionObserver, §5), last visited
 * section, the stepper fades on phones, key-number tiles that mark their number in the text,
 * and the direction of the view transition between sections.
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
import { SECTION_KEYS, type SectionKey } from '@/i18n/routes';
import { scope, type Scope } from '@/lib/lifecycle';

const isDone = (p: Progress, slug: string, key: string): boolean =>
  key === 'quiz' ? isQuizPassed(p, slug) : isSectionDone(p, slug, key as ContentSection);

function srText(root: HTMLElement, current: boolean, done: boolean): string {
  const parts: string[] = [];
  if (current) parts.push(root.dataset.srCurrent ?? '');
  if (done) parts.push(root.dataset.srDone ?? '');
  return parts.length ? ` (${parts.join(', ')})` : '';
}

function setSr(el: Element, text: string): void {
  const sr = el.querySelector('[data-step-sr]');
  if (sr && sr.textContent !== text) sr.textContent = text;
}

function applyStepper(p: Progress): void {
  document.querySelectorAll<HTMLElement>('[data-stepper]').forEach((root) => {
    const slug = root.dataset.slug ?? '';
    root.querySelectorAll<HTMLElement>('[data-step]').forEach((a) => {
      const done = isDone(p, slug, a.dataset.step ?? '');
      const current = a.getAttribute('aria-current') === 'step';
      a.dataset.state = current ? 'current' : done ? 'done' : 'open';
      setSr(a, srText(root, current, done));
    });
  });
  document.querySelectorAll<HTMLElement>('[data-rail-steps]').forEach((root) => {
    const slug = root.dataset.slug ?? '';
    let count = 0;
    root.querySelectorAll<HTMLElement>('[data-rail-step]').forEach((a) => {
      const done = isDone(p, slug, a.dataset.railStep ?? '');
      const current = a.getAttribute('aria-current') === 'step';
      if (done) count++;
      const row = a.closest<HTMLElement>('[data-rail-row]');
      if (row)
        row.dataset.state = current ? (done ? 'current-done' : 'current') : done ? 'done' : 'open';
      setSr(a, srText(root, current, done));
    });
    const card = root.parentElement;
    const text = card?.querySelector<HTMLElement>('[data-rail-count]');
    const total = SECTION_KEYS.length;
    if (text?.dataset.template) {
      const s = text.dataset.template
        .replace('{done}', String(count))
        .replace('{total}', String(total));
      if (text.textContent !== s) text.textContent = s;
    }
    const bar = card?.querySelector<HTMLElement>('[data-rail-bar]');
    if (bar) bar.style.transform = `scaleX(${count / total})`;
  });
}

function wireSectionEnd(sc: Scope): void {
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
  // The chip sits in the Merksatz card or, without one, in the section end itself.
  const chip = document.querySelector<HTMLElement>('[data-section-done]');
  const show = (fresh: boolean) => {
    el.dataset.done = 'true';
    if (!chip) return;
    if (fresh) chip.dataset.fresh = 'true';
    chip.hidden = false;
  };
  if (isSectionDone(loadProgress(), slug, section)) {
    show(false);
    return;
  }
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      updateProgress((p) => markSection(p, slug, section));
      show(true);
      observer.disconnect();
    },
    { threshold: 0 },
  );
  observer.observe(el);
  sc.cleanup(() => observer.disconnect());
}

/** Phones: fade the stepper edges only where more chips hide. */
function wireStepperFades({ signal }: Scope): void {
  document.querySelectorAll<HTMLElement>('.stepper').forEach((s) => {
    const update = () => {
      const max = s.scrollWidth - s.clientWidth;
      s.classList.toggle('has-more-start', max > 1 && s.scrollLeft > 1);
      s.classList.toggle('has-more-end', max > 1 && s.scrollLeft < max - 1);
    };
    update();
    s.addEventListener('scroll', update, { passive: true, signal });
    window.addEventListener('resize', update, { passive: true, signal });
  });
}

/** Key-number tiles in the rail mark the same number in the text; a click scrolls to it. */
function wireKeyNums({ signal }: Scope): void {
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll<HTMLButtonElement>('[data-hl-num]').forEach((btn) => {
    const key = btn.dataset.hlNum ?? '';
    const targets = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.prose .num')).filter(
        (n) => n.dataset.num === key,
      );
    const set = (on: boolean) =>
      targets().forEach((n) => {
        if (on) n.dataset.hl = 'true';
        else delete n.dataset.hl;
      });
    btn.addEventListener('mouseenter', () => set(true), { signal });
    btn.addEventListener('mouseleave', () => set(false), { signal });
    btn.addEventListener('focus', () => set(true), { signal });
    btn.addEventListener('blur', () => set(false), { signal });
    btn.addEventListener(
      'click',
      () => {
        const first = targets()[0];
        if (!first) return;
        set(true);
        first.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' });
      },
      { signal },
    );
  });
}

/*
 * View transition between sections (Chrome; elsewhere a normal page change). The new page sets
 * the direction in «pagereveal» (inline script in ModuleHeader.astro, it must run before the
 * first paint). The old page drops the names of a header that is scrolled out of view, so it
 * does not fly down into place but fades with the page.
 */
function wireViewTransitions({ signal }: Scope): void {
  window.addEventListener(
    'pageswap',
    (ev) => {
      if (!(ev as Event & { viewTransition?: unknown }).viewTransition) return;
      const head = document.querySelector('.mod-head');
      const far = !head || head.getBoundingClientRect().bottom < 0;
      document.documentElement.toggleAttribute('data-vt-far', far);
    },
    { signal },
  );
  // Back/forward cache: the page comes back without the marker.
  window.addEventListener(
    'pageshow',
    () => document.documentElement.removeAttribute('data-vt-far'),
    { signal },
  );
}

/**
 * Idempotent (D-48): the offline file calls it after every route change; each call first ends
 * the observers, listeners and the progress subscription of the previous one.
 */
export function initModulePage(): void {
  const sc = scope('module');
  applyStepper(loadProgress());
  sc.cleanup(onProgress(applyStepper));
  wireSectionEnd(sc);
  wireStepperFades(sc);
  wireKeyNums(sc);
  wireViewTransitions(sc);
}
