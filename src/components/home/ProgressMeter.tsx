/**
 * Progress meter in the head of «Dein Lernpfad» (Phase D): a ring with the percent, the done
 * modules and steps, and a link to where you continue. First visit: an empty ring and «Noch nicht
 * gestartet · rund 2½ Stunden», never a bare zero percent. The arc fills on first view (900 ms, reduced
 * motion: at once). Progress only from the browser (src/lib/progress.ts).
 */
import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { home } from '@/i18n/dict/home';
import { translator } from '@/i18n/types';
import { fmtPct } from '@/lib/format';
import { loadProgress, onProgress, type Progress } from '@/lib/progress';
import { hoursText, progressSummary } from '@/lib/home/progress-view';

const t = translator(home, 'de');

export interface MeterModule {
  slug: string;
  n: string;
  title: string;
  /** Section labels («1 Public vs. Private») and links, then the quiz. */
  steps: { key: string; label: string; href: string }[];
}

export interface ProgressMeterProps {
  modules: MeterModule[];
  minutes: number;
}

const R = 24;

export default function ProgressMeter({ modules, minutes }: ProgressMeterProps): JSX.Element {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => {
    setP(loadProgress());
    return onProgress(setP);
  }, []);
  const slugs = modules.map((m) => m.slug);
  const s = p ? progressSummary(p, slugs) : null;
  const started = s?.started ?? false;
  const percent = started ? s!.percent : 0;
  const m = modules.find((x) => x.slug === s?.next.slug) ?? modules[0]!;
  const step = m.steps.find((x) => x.key === (s?.next.section ?? '1')) ?? m.steps[0]!;
  const pct = fmtPct(percent / 100, 0);
  const aria = started
    ? t('meter.aria', { p: pct, done: s!.doneModules, total: modules.length })
    : t('meter.ariaStart');

  return (
    <div
      class="pm"
      data-progress-meter
      data-percent={percent}
      data-started={started ? 'true' : 'false'}
    >
      <span class="pm-ring">
        <svg viewBox="0 0 56 56" width="56" height="56" role="img" aria-label={aria}>
          <circle class="pm-track" cx="28" cy="28" r={R} />
          <circle
            class="pm-arc"
            cx="28"
            cy="28"
            r={R}
            pathLength={100}
            transform="rotate(-90 28 28)"
            style={{ strokeDashoffset: `${100 - (p ? percent : 0)}` }}
          />
        </svg>
        {started && (
          <span class="pm-pct" aria-hidden="true">
            {pct}
          </span>
        )}
      </span>
      <span class="pm-text">
        <span class="pm-line" aria-live="polite">
          {started
            ? t('meter.done', {
                done: s!.doneModules,
                total: modules.length,
                units: s!.units,
                all: s!.totalUnits,
              })
            : t('meter.start', { hours: hoursText(minutes) })}
        </span>
        <a class="pm-next" href={step.href}>
          {started
            ? t('meter.next', { n: m.n, step: step.label })
            : t('meter.first', { n: m.n, title: m.title })}
        </a>
      </span>
    </div>
  );
}
