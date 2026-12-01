/**
 * The dark lab stage (docs/design/C-Labor.dc.html, docs/MASTER_PROMPT.md §8): grid, soft glow
 * in the family colour, glass scenario chips, controls left and chart right (on phones: chart
 * first, then KPIs, then controls), KPI tiles. Below the stage, on the light page: «Was du
 * siehst», «Werte als Tabelle» and «Im Labor öffnen».
 *
 * Every lab island renders its content through this shell so all labs look and behave alike.
 */
import type { ComponentChildren, JSX } from 'preact';
import type { Family } from '@/data/modules';
import { lab as labDict } from '@/i18n/dict/lab';
import { translator } from '@/i18n/types';
import { labPath } from '@/i18n/routes';

const t = translator(labDict, 'de');

export interface LabShellProps {
  /** Lab id from src/data/labs.ts (for «Im Labor öffnen» and test hooks). */
  id: string;
  family: Family;
  /** Accessible name of the whole lab. */
  title: string;
  /** Mono line at the top left, e.g. «Beispielfirma · EBITDA USD 20 Mio.». */
  eyebrow?: string;
  /** Scenario chips (use <Choice>). */
  scenarios?: ComponentChildren;
  /** Sliders and toggles. */
  controls?: ComponentChildren;
  /** The chart (SVG with role="img" and aria-label). */
  chart: ComponentChildren;
  /** KPI tiles (use <KpiRow>). */
  kpis?: ComponentChildren;
  /** Extra content on the stage under the chart (e.g. a bridge or a timeline). */
  extra?: ComponentChildren;
  /** «Was du siehst»: short explanation that follows the current state. */
  whatYouSee?: ComponentChildren;
  /** «Werte als Tabelle»: a <table> (wrapped in a focusable scroll frame). */
  table?: ComponentChildren;
  /** Hide «Im Labor öffnen» (on the lab page itself). */
  fullPage?: boolean;
  /** Layout: controls left (default) or no control column. */
  layout?: 'controls' | 'wide';
}

export function LabShell(p: LabShellProps): JSX.Element {
  const layout = p.layout ?? (p.controls ? 'controls' : 'wide');
  return (
    <section class="lab-shell" data-family={p.family} data-lab={p.id} aria-label={p.title}>
      <div class={`lab-stage layout-${layout}`}>
        <div class="lab-glow" aria-hidden="true" />
        {(p.eyebrow || p.scenarios) && (
          <div class="lab-head">
            {p.eyebrow && <p class="lab-eyebrow">{p.eyebrow}</p>}
            {p.scenarios && <div class="lab-scenarios">{p.scenarios}</div>}
          </div>
        )}
        {p.controls && (
          <div class="lab-controls" role="group" aria-label={t('lab.controls')}>
            {p.controls}
          </div>
        )}
        <div class="lab-chart">{p.chart}</div>
        {p.kpis && <div class="lab-kpis">{p.kpis}</div>}
        {p.extra && <div class="lab-extra">{p.extra}</div>}
        <p class="lab-note">{t('lab.example')}</p>
      </div>
      {(p.whatYouSee || p.table || !p.fullPage) && (
        <div class="lab-below">
          {p.whatYouSee && (
            <details class="disclosure lab-disclosure" open>
              <summary>{t('lab.whatYouSee')}</summary>
              <div class="disclosure-body lab-explain">{p.whatYouSee}</div>
            </details>
          )}
          {p.table && (
            <details class="disclosure lab-disclosure">
              <summary>{t('lab.table')}</summary>
              <div class="disclosure-body">
                <div
                  class="scroll-frame"
                  tabIndex={0}
                  role="region"
                  aria-label={t('lab.tableScroll')}
                >
                  {p.table}
                </div>
              </div>
            </details>
          )}
          {!p.fullPage && (
            <a class="btn btn-light lab-open" href={labPath(p.id)}>
              {t('lab.open')}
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
          )}
        </div>
      )}
    </section>
  );
}
