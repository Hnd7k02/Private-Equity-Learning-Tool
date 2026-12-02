/**
 * Learning path as a J-curve (§8.11, docs/design/C-Start.dc.html): the curve in family colours,
 * stations as buttons with status (open, started, done), dashed drop lines to a label row, and a
 * preview card of the selected station. Under 760 px a vertical list with expandable previews.
 * Status comes from the progress in the browser (src/lib/progress.ts); without storage all open.
 *
 * Phase D: the curve is the progress bar (walked segments solid, the segment into the current
 * station half, the rest faint), «Du bist hier» above the current station, and the preview is
 * the resume card (section chips done / next / open, «Weiter mit 3 Bridge»). Phones: a spine
 * links the numbers, the current row starts open, rows open with a height reveal.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { home } from '@/i18n/dict/home';
import { translator } from '@/i18n/types';
import { curvePath, stationPoints } from '@/lib/home/path';
import { journey, moduleChips, type ChipState } from '@/lib/home/progress-view';
import {
  loadProgress,
  moduleStatus,
  onProgress,
  resumeTarget,
  type ModuleState,
  type Progress,
} from '@/lib/progress';
import { HomeIcon } from '@/components/home/icons';

const t = translator(home, 'de');

export interface PathModule {
  slug: string;
  n: string;
  family: 'mechanik' | 'rendite' | 'strategien' | 'praxis';
  familyLabel: string;
  title: string;
  /** Short station label for narrow curves («Secondaries»). */
  short: string;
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
const LABEL_Y = 252;

const empty: Progress = { v: 1, sections: {}, quiz: {} };

function Chip({
  href,
  state,
  children,
}: {
  href: string;
  state: ChipState;
  children: JSX.Element | (JSX.Element | string)[] | string;
}) {
  return (
    <a class="lp-section" href={href} data-state={state}>
      {state === 'done' && <HomeIcon name="check" size={14} />}
      {children}
    </a>
  );
}

function Preview({
  m,
  state,
  p,
  titleId,
  resume = false,
}: {
  m: PathModule;
  state: ModuleState;
  p: Progress;
  titleId: string;
  resume?: boolean;
}) {
  const chips = moduleChips(p, m.slug);
  const nextIdx = chips.next === 'quiz' ? -1 : Number(chips.next) - 1;
  const nextHref = chips.next === 'quiz' ? m.quizHref : m.sections[nextIdx]!.href;
  const nextLabel =
    chips.next === 'quiz' ? t('path.quiz') : `${nextIdx + 1} ${m.sections[nextIdx]!.label}`;
  const cta =
    state === 'current'
      ? t('path.continueWith', { step: nextLabel })
      : state === 'done'
        ? t('path.again')
        : t('path.start');
  return (
    <div
      class="lp-preview"
      data-family={m.family}
      key={m.slug}
      {...(resume ? { 'data-resume': '' } : {})}
    >
      <div class="lp-preview-main">
        <p class="lp-preview-kicker">
          <span class="chip chip-family">
            {m.n} · {m.familyLabel}
          </span>
          <span class={`lp-state lp-state-${state}`}>{t(`path.state.${state}`)}</span>
        </p>
        <h3
          class="h3 lp-preview-title"
          id={titleId}
          style={`view-transition-name: module-${m.n}`}
          {...(resume ? { 'data-resume-title': '' } : {})}
        >
          {m.headline}
        </h3>
        <p class="lp-preview-lead">{m.lead}</p>
        <ul class="lp-sections" aria-label={t('path.sections')}>
          {m.sections.map((s, i) => (
            <li key={s.href}>
              <Chip href={s.href} state={state === 'open' ? 'open' : chips.sections[i]!}>
                <span class="mono">{i + 1}</span> {s.label}
              </Chip>
            </li>
          ))}
          <li>
            <Chip href={m.quizHref} state={state === 'open' ? 'open' : chips.quiz}>
              {t('path.quiz')}
            </Chip>
          </li>
        </ul>
      </div>
      <div class="lp-labbox">
        <p class="lp-labbox-kicker">{t('path.interactive')}</p>
        <p class="lp-labbox-title">{m.interactive}</p>
        <p class="lp-labbox-meta">{t('path.meta', { min: m.minutes })}</p>
        <a
          class="btn lp-labbox-btn"
          href={state === 'current' ? nextHref : m.href}
          {...(resume ? { 'data-resume-cta': '' } : {})}
        >
          {cta}
          <HomeIcon name="arrow-right" size={16} />
        </a>
      </div>
    </div>
  );
}

export default function LearningPath({ modules }: LearningPathProps): JSX.Element {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const userOpened = useRef(false);

  useEffect(() => {
    const p = loadProgress();
    setProgress(p);
    const target = resumeTarget(p);
    const idx = modules.findIndex((m) => m.slug === target.slug);
    if (idx >= 0) {
      setSelected(idx);
      // phones: the current row starts open
      if (target.started) setOpen(idx);
    }
    return onProgress(setProgress);
  }, []);

  useEffect(() => {
    if (!userOpened.current || open === null) return;
    const el = rowRefs.current[open];
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const id = window.setTimeout(
      () => el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }),
      reduce ? 0 : 230,
    );
    return () => window.clearTimeout(id);
  }, [open]);

  const p = progress ?? empty;
  const slugs = useMemo(() => modules.map((m) => m.slug), [modules]);
  const states = useMemo(
    () => modules.map((m) => (progress ? moduleStatus(progress, m.slug).state : 'open')),
    [progress, modules],
  );
  const path = useMemo(() => journey(p, slugs), [p, slugs]);
  const pts = useMemo(() => stationPoints(modules.length), [modules.length]);
  const sel = modules[selected]!;
  const here = path.here;
  const hereModule = here === null ? null : modules[here]!;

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
    <div class="lp" data-path data-journey={here === null ? 'none' : 'started'}>
      {/* Tablet and desktop: J-curve */}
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
            {pts.slice(1).map((pt, k) => {
              const i = k + 1;
              const prev = pts[k]!;
              const fam = `fam-${modules[i]!.family}`;
              const st = path.segments[i]!;
              const d = curvePath(prev.x, pt.x, W, H);
              if (st === 'walked')
                return (
                  <path
                    key={i}
                    d={d}
                    class={`lp-seg ${fam} is-walked`}
                    pathLength={1}
                    style={{ '--i': k }}
                  />
                );
              return (
                <g key={i}>
                  <path d={d} class="lp-seg-track" />
                  <path d={d} class={`lp-seg ${fam} is-ahead`} />
                  {st === 'half' && (
                    <path
                      d={curvePath(prev.x, (prev.x + pt.x) / 2, W, H)}
                      class={`lp-seg ${fam} is-walked`}
                      pathLength={1}
                      style={{ '--i': k }}
                    />
                  )}
                </g>
              );
            })}
            {pts.map((pt, i) => (
              <line
                key={i}
                x1={pt.x * W}
                x2={pt.x * W}
                y1={pt.y * H + 22}
                y2={LABEL_Y - 44}
                class={`lp-drop ${i === selected ? 'is-sel' : ''}`}
              />
            ))}
            <text class="lp-start" x={pts[0]!.x * W - 30} y={pts[0]!.y * H + 4} text-anchor="end">
              {t('path.startLabel')}
            </text>
          </svg>
          {hereModule && here !== null && (
            <span
              class="lp-here"
              aria-hidden="true"
              data-family={hereModule.family}
              style={`left:${(pts[here]!.x * 100).toFixed(2)}%;top:${(((pts[here]!.y * H - 30) / LABEL_Y) * 100).toFixed(2)}%`}
            >
              {t('path.here')}
            </span>
          )}
          <ol class="lp-stations" aria-label={t('path.stations')}>
            {modules.map((m, i) => {
              const pt = pts[i]!;
              const st = states[i]!;
              return (
                <li
                  key={m.slug}
                  class="lp-station-li"
                  style={`left:${(pt.x * 100).toFixed(2)}%;top:${((pt.y * H) / LABEL_Y) * 100}%`}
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
                    {st === 'done' && (
                      <span class="lp-check">
                        <HomeIcon name="check" size={12} />
                      </span>
                    )}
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
                <span class="lp-label-long">{m.title}</span>
                <span class="lp-label-short">{m.short}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div id="lp-preview-desktop" class="lp-preview-wrap card" aria-live="polite">
        <Preview m={sel} state={states[selected]!} p={p} titleId="lp-sel-title" resume />
      </div>

      {/* Phone: vertical list on a spine */}
      <ol class="lp-list" aria-label={t('path.stations')}>
        {modules.map((m, i) => {
          const st = states[i]!;
          const isOpen = open === i;
          const isHere = here === i;
          return (
            <li
              key={m.slug}
              class={`lp-row ${isOpen ? 'is-open' : ''}`}
              data-family={m.family}
              data-seg={path.segments[i]}
              data-next-seg={path.segments[i + 1] ?? 'end'}
              ref={(el) => {
                rowRefs.current[i] = el;
              }}
            >
              <button
                type="button"
                class="lp-row-btn"
                aria-expanded={isOpen}
                aria-controls={`lp-row-${i}`}
                onClick={() => {
                  userOpened.current = true;
                  setOpen(isOpen ? null : i);
                }}
              >
                <span class={`lp-row-n mono st-${st}`}>
                  {st === 'done' ? (
                    <>
                      <HomeIcon name="check" size={16} />
                      <span class="sr-only">{m.n}</span>
                    </>
                  ) : (
                    m.n
                  )}
                </span>
                <span class="lp-row-text">
                  <span class="lp-row-title">{m.title}</span>
                  <span class="lp-row-meta">
                    {m.familyLabel} · {m.minutes} min · {t(`path.state.${st}`)}
                  </span>
                </span>
                {isHere && !isOpen ? (
                  <span class="lp-row-pill" aria-hidden="true">
                    {t('path.rowNext')}
                  </span>
                ) : (
                  <HomeIcon name="chevron-down" size={18} class="lp-row-chev" />
                )}
              </button>
              <div id={`lp-row-${i}`} class="lp-row-body" inert={!isOpen}>
                <div class="lp-row-inner">
                  <Preview m={m} state={st} p={p} titleId={`lp-row-title-${i}`} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
