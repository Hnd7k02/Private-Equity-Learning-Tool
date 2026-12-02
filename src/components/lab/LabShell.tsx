/**
 * The dark lab stage (docs/design/C-Labor.dc.html, docs/MASTER_PROMPT.md §8): grid, soft glow
 * in the family colour, glass scenario chips, controls left and chart right, KPI tiles. Below the
 * stage, on the light page: «Was du siehst», «Werte als Tabelle» and «Im Labor öffnen».
 *
 * Tablets (761–1099 px): chart full width, KPIs, then the controls in two columns.
 * Phones (≤ 760 px, after hydration): the controls become a bottom sheet with a fixed KPI strip on
 * top (useLabDock.ts), so chart, KPIs and the slider under the thumb are on screen together.
 * Before hydration and without JavaScript the stage stays stacked: chart, KPIs, controls.
 *
 * Every lab island renders its content through this shell so all labs look and behave alike.
 */
import type { ComponentChildren, JSX, VNode } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Family } from '@/data/modules';
import { usePrefersReducedMotion } from '@/components/ui/hooks';
import { lab as labDict } from '@/i18n/dict/lab';
import { translator } from '@/i18n/types';
import { labPath } from '@/i18n/routes';
import { KpiDock, KpiRow, type KpiDef } from './Kpi';
import { useLabDock } from './useLabDock';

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
  /** KPI tiles (use <KpiRow>; its items also fill the phone dock). */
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

/** KPI items of the <KpiRow> passed as `kpis` (directly or inside a wrapper), for the dock. */
function kpiItems(node: ComponentChildren, depth = 0): KpiDef[] | undefined {
  if (Array.isArray(node)) {
    for (const n of node) {
      const found = kpiItems(n as ComponentChildren, depth);
      if (found) return found;
    }
    return undefined;
  }
  const v = node as VNode<{ items?: KpiDef[]; children?: ComponentChildren }> | null;
  if (!v || typeof v !== 'object' || !('type' in v)) return undefined;
  if (v.type === KpiRow) return v.props.items;
  return depth < 2 ? kpiItems(v.props.children, depth + 1) : undefined;
}

function Chevron(): JSX.Element {
  return (
    <svg class="lab-dock-chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path
        d="M3 8.5L7 4.5l4 4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

export function LabShell(p: LabShellProps): JSX.Element {
  const layout = p.layout ?? (p.controls ? 'controls' : 'wide');
  const uid = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const rm = usePrefersReducedMotion();
  const dockable = !!p.controls && layout === 'controls';
  const dock = useLabDock(dockable, stageRef, dockRef);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (dock.state === 'off') return;
    setCount(dockRef.current?.querySelectorAll('input[type="range"]').length ?? 0);
  }, [dock.state, p.controls]);
  const items = kpiItems(p.kpis);

  // «Leverage 6.5× statt 5.0×»: what differs from the base case, read from the sliders after
  // each render and written straight into the note row (no second render while a slider moves)
  const diffRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const out = diffRef.current;
    const root = stageRef.current;
    if (!out || !root) return;
    const parts = [...root.querySelectorAll<HTMLElement>('.lab-slider[data-base]')].map((el) =>
      t('lab.diff.item', {
        label: el.querySelector('.lab-slider-label')?.textContent?.trim() ?? '',
        value: el.querySelector('.lab-slider-value')?.textContent?.trim() ?? '',
        base: el.dataset.base ?? '',
      }),
    );
    const shown = parts.slice(0, 3);
    if (parts.length > 3) shown.push(t('lab.diff.more', { n: parts.length - 3 }));
    const text = parts.length ? `${t('lab.diff.lead')} ${shown.join(' · ')}` : '';
    if (out.textContent !== text) out.textContent = text;
  });
  const open = dock.state === 'open';

  // swipe on the toggle: up opens, down closes (a tap toggles)
  const swipe = useRef<{ y: number; at: number } | null>(null);
  // time of the last swipe: the click that follows it is ignored. −∞ until the first swipe, so a
  // tap in the first 400 ms after the page loads still toggles (0 swallowed it on fast devices).
  const swiped = useRef(Number.NEGATIVE_INFINITY);
  const toggle = (next: boolean) => {
    dock.setOpen(next);
    if (!next) return;
    // after the sheet is laid out: bring the chart between header and sheet, its lower part
    // (bars, axis) first; a chart taller than the room keeps its top under the header
    requestAnimationFrame(() => {
      const chart = stageRef.current?.querySelector<HTMLElement>('.lab-chart');
      const sheet = dockRef.current;
      if (!chart || !sheet) return;
      const r = chart.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const bottom = window.innerHeight - sheet.offsetHeight - 8;
      let dy = r.bottom - bottom;
      if (r.top - dy < top) dy = r.top - top;
      if (Math.abs(dy) > 4) window.scrollBy({ top: dy, behavior: rm ? 'auto' : 'smooth' });
    });
  };

  return (
    <section
      class="lab-shell"
      data-family={p.family}
      data-lab={p.id}
      aria-label={p.title}
      data-dock={dock.state === 'off' ? undefined : dock.state}
      data-dock-shown={dock.state !== 'off' && dock.shown ? '' : undefined}
    >
      <div class={`lab-stage layout-${layout}`} ref={stageRef}>
        <div class="lab-glow" aria-hidden="true" />
        {(p.eyebrow || p.scenarios) && (
          <div class="lab-head">
            {p.eyebrow && <p class="lab-eyebrow">{p.eyebrow}</p>}
            {p.scenarios && <div class="lab-scenarios">{p.scenarios}</div>}
          </div>
        )}
        {p.controls && (
          <div class="lab-controls" role="group" aria-label={t('lab.controls')} ref={dockRef}>
            {dockable && (
              <div class="lab-dock-top">
                <button
                  type="button"
                  class="lab-dock-toggle"
                  aria-expanded={open}
                  aria-controls={`${uid}-ctl`}
                  onClick={() => {
                    if (performance.now() - swiped.current < 400) return;
                    toggle(!open);
                  }}
                  onPointerDown={(e) => {
                    swipe.current = { y: e.clientY, at: performance.now() };
                  }}
                  onPointerUp={(e) => {
                    const s = swipe.current;
                    swipe.current = null;
                    if (!s) return;
                    const dy = e.clientY - s.y;
                    if (Math.abs(dy) < 24) return;
                    swiped.current = performance.now();
                    toggle(dy < 0);
                  }}
                >
                  <span class="lab-dock-grip" aria-hidden="true" />
                  <span class="lab-dock-title">{t('lab.controls')}</span>
                  {count > 0 && (
                    <span class="lab-dock-count" aria-hidden="true">
                      {count}
                    </span>
                  )}
                  <Chevron />
                </button>
                {items && <KpiDock items={items} />}
              </div>
            )}
            <div class="lab-controls-body" id={`${uid}-ctl`}>
              {p.controls}
            </div>
          </div>
        )}
        <div class="lab-chart">{p.chart}</div>
        {p.kpis && <div class="lab-kpis">{p.kpis}</div>}
        {p.extra && <div class="lab-extra">{p.extra}</div>}
        <p class="lab-note">
          <span>{t('lab.example')}</span>
          <span class="lab-diff" ref={diffRef} />
        </p>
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
