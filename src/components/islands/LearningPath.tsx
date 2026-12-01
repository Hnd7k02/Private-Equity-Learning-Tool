/**
 * Learning path as a J-curve (§8.11, docs/design/C-Start.dc.html): the curve in family colours,
 * stations as buttons with status (open, started, done), dashed drop lines to a label row, and a
 * preview card of the selected station. Under 900 px a vertical list with expandable previews.
 * Status comes from the progress in the browser (src/lib/progress.ts); without storage all open.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { home } from '@/i18n/dict/home';
import { translator } from '@/i18n/types';
import { curvePath, stationPoints } from '@/lib/home/path';
import {
  doneModules,
  loadProgress,
  moduleStatus,
  onProgress,
  overallPercent,
  resumeTarget,
  type ModuleState,
  type Progress,
} from '@/lib/progress';

const t = translator(home, 'de');

export interface PathModule {
  slug: string;
  n: string;
  family: 'mechanik' | 'rendite' | 'strategien' | 'praxis';
  familyLabel: string;
  title: string;
  headline: string;
  lead: string;
  interactive: string;
  minutes: number;
  sections: { label: string; href: string }[];
  quizHref: string;
  href: string;
}

export interface LearningPathProps {
  modules: PathModule[];
}

const W = 1000;
const H = 260;
const LABEL_Y = 300;

function StatusIcon({ state }: { state: ModuleState }): JSX.Element | null {
  if (state !== 'done') return null;
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" class="lp-check">
      <path d="M3.5 8.4L6.6 11.4L12.5 4.8" />
    </svg>
  );
}

function Preview({ m, state, titleId }: { m: PathModule; state: ModuleState; titleId: string }) {
  return (
    <div class="lp-preview" data-family={m.family}>
      <div class="lp-preview-main">
        <p class="lp-preview-kicker">
          <span class="chip chip-family">
            {m.n} · {m.familyLabel}
          </span>
          <span class={`lp-state lp-state-${state}`}>{t(`path.state.${state}`)}</span>
        </p>
        <h3 class="h3 lp-preview-title" id={titleId} style={`view-transition-name: module-${m.n}`}>
          {m.headline}
        </h3>
        <p class="lp-preview-lead">{m.lead}</p>
        <ul class="lp-sections" aria-label={t('path.sections')}>
          {m.sections.map((s, i) => (
            <li key={s.href}>
              <a class="lp-section" href={s.href}>
                <span class="mono">{i + 1}</span> {s.label}
              </a>
            </li>
          ))}
          <li>
            <a class="lp-section" href={m.quizHref}>
              {t('path.quiz')}
            </a>
          </li>
        </ul>
      </div>
      <div class="lp-labbox">
        <p class="lp-labbox-kicker">{t('path.interactive')}</p>
        <p class="lp-labbox-title">{m.interactive}</p>
        <p class="lp-labbox-meta">{t('path.meta', { min: m.minutes })}</p>
        <a class="btn lp-labbox-btn" href={m.href}>
          {state === 'current' ? t('path.continue') : t('path.start')}
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path
              d="M2 7H12M8 3L12 7L8 11"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </a>
      </div>
    </div>
  );
}

export default function LearningPath({ modules }: LearningPathProps): JSX.Element {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const p = loadProgress();
    setProgress(p);
    const target = resumeTarget(p);
    const idx = modules.findIndex((m) => m.slug === target.slug);
    if (idx >= 0) setSelected(idx);
    return onProgress(setProgress);
  }, []);

  const states = useMemo(
    () => modules.map((m) => (progress ? moduleStatus(progress, m.slug).state : 'open')),
    [progress, modules],
  );
  const pts = useMemo(() => stationPoints(modules.length), [modules.length]);
  const percent = progress ? overallPercent(progress) : 0;
  const done = progress ? doneModules(progress) : 0;
  const sel = modules[selected]!;

  const onKey = (e: KeyboardEvent, i: number) => {
    let j: number;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = Math.min(modules.length - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = Math.max(0, i - 1);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = modules.length - 1;
    else return;
    e.preventDefault();
    setSelected(j);
    const el = document.querySelector<HTMLButtonElement>(`[data-station="${j}"]`);
    el?.focus();
  };

  return (
    <div class="lp" data-path>
      <div class="lp-progress" aria-live="polite">
        <span class="lp-percent mono">{t('path.percent', { p: percent })}</span>
        <span class="lp-done">{t('path.done', { done, total: modules.length })}</span>
      </div>

      {/* Desktop: J-curve */}
      <div class="lp-curve card">
        <div class="lp-legend" aria-hidden="true">
          {['mechanik', 'rendite', 'strategien', 'praxis'].map((f) => {
            const m = modules.find((x) => x.family === f);
            return m ? (
              <span key={f} class="lp-legend-item" data-family={f}>
                {m.familyLabel}
              </span>
            ) : null;
          })}
        </div>
        <div class="lp-stage">
          <svg viewBox={`0 0 ${W} ${LABEL_Y}`} class="lp-svg" aria-hidden="true">
            <path d={curvePath(0, pts[0]!.x, W, H)} class="lp-lead-in" />
            {pts.slice(1).map((p, i) => (
              <path
                key={i}
                d={curvePath(pts[i]!.x, p.x, W, H)}
                class={`lp-seg fam-${modules[i + 1]!.family}`}
              />
            ))}
            {pts.map((p, i) => (
              <line
                key={i}
                x1={p.x * W}
                x2={p.x * W}
                y1={p.y * H + 22}
                y2={LABEL_Y - 34}
                class={`lp-drop ${i === selected ? 'is-sel' : ''}`}
              />
            ))}
          </svg>
          <ol class="lp-stations" aria-label={t('path.stations')}>
            {modules.map((m, i) => {
              const p = pts[i]!;
              const st = states[i]!;
              return (
                <li
                  key={m.slug}
                  class="lp-station-li"
                  style={`left:${(p.x * 100).toFixed(2)}%;top:${((p.y * H) / LABEL_Y) * 100}%`}
                >
                  <button
                    type="button"
                    class={`lp-station st-${st} ${i === selected ? 'is-sel' : ''}`}
                    data-family={m.family}
                    data-station={i}
                    aria-pressed={i === selected}
                    aria-controls="lp-preview-desktop"
                    aria-label={`${m.n} ${m.title}, ${t(`path.state.${st}`)}`}
                    onClick={() => setSelected(i)}
                    onKeyDown={(e) => onKey(e as unknown as KeyboardEvent, i)}
                  >
                    <span class="mono">{m.n}</span>
                    <StatusIcon state={st} />
                  </button>
                </li>
              );
            })}
          </ol>
          <div class="lp-labels" aria-hidden="true">
            {modules.map((m, i) => (
              <span
                key={m.slug}
                class={`lp-label ${i === selected ? 'is-sel' : ''}`}
                style={`left:${(pts[i]!.x * 100).toFixed(2)}%`}
              >
                {m.title}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div id="lp-preview-desktop" class="lp-preview-wrap card" aria-live="polite">
        <Preview m={sel} state={states[selected]!} titleId="lp-sel-title" />
      </div>

      {/* Phone and small tablet: vertical list */}
      <ol class="lp-list" aria-label={t('path.stations')}>
        {modules.map((m, i) => {
          const st = states[i]!;
          const isOpen = open === i;
          return (
            <li key={m.slug} class="lp-row card" data-family={m.family}>
              <button
                type="button"
                class="lp-row-btn"
                aria-expanded={isOpen}
                aria-controls={`lp-row-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span class={`lp-row-n mono st-${st}`}>{m.n}</span>
                <span class="lp-row-text">
                  <span class="lp-row-title">{m.title}</span>
                  <span class="lp-row-meta">
                    {m.familyLabel} · {m.minutes} min · {t(`path.state.${st}`)}
                  </span>
                </span>
                <svg
                  class="lp-row-chev"
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                >
                  <path d="M3 5L7 9L11 5" fill="none" stroke="currentColor" stroke-width="1.8" />
                </svg>
              </button>
              {isOpen && (
                <div id={`lp-row-${i}`} class="lp-row-body">
                  <Preview m={m} state={st} titleId={`lp-row-title-${i}`} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
