/**
 * Chart kit of the labs (Phase D): tooltips with the derivation, the keyboard cursor and
 * callouts that point into the chart.
 *
 * - `useChartCursor(count)` holds the hovered or focused mark (index) and whether a tap pinned it.
 * - `<ChartFrame>` wraps a lab's SVG: one tab stop (role group, «Diagramm»), ←/→/Home/End move
 *   the cursor, Esc hides, a polite live region speaks the tip (debounced). Pointer: hover shows,
 *   a tap or click pins, a tap outside or Esc closes. Marks are hit rects with `data-ct-i`.
 * - The tip is an HTML box placed by `placeTip` so it never covers the mark it describes; below
 *   480 px it docks full width at the top or bottom of the chart.
 * - `<ChartCallout>`: leader line, dot and a glass label (SVG, aria-hidden: the same text is in
 *   «Was du siehst» or the chart label).
 *
 * Every value shown is a string the lab formatted from a core result.
 */
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { chart as chartDict } from '@/i18n/dict/chart';
import { translator } from '@/i18n/types';
import {
  placeTip,
  stepCursor,
  tipSpeech,
  type Box,
  type CalloutLayout,
  type TipData,
} from '@/lib/labs/chart-tip';
import '@/styles/labs/chart-kit.css';

const t = translator(chartDict, 'de');

export interface ChartCursor {
  index: number | null;
  pinned: boolean;
  count: number;
  set: (index: number | null, pinned?: boolean) => void;
}

/** Cursor over `count` marks (bars, years, tranches). Resets when the count changes. */
export function useChartCursor(count: number): ChartCursor {
  const [state, setState] = useState<{ index: number | null; pinned: boolean }>({
    index: null,
    pinned: false,
  });
  const index = state.index !== null && state.index < count ? state.index : null;
  return {
    index,
    pinned: index !== null && state.pinned,
    count,
    set: (i, pinned = false) =>
      setState((prev) =>
        prev.index === i && prev.pinned === pinned
          ? prev
          : { index: i, pinned: i !== null && pinned },
      ),
  };
}

/** Props of a mark group: dims the others while one is under the cursor. */
export function markProps(
  cur: ChartCursor,
  i: number,
): { 'data-ct-mark': string; 'data-ct-on'?: string } {
  return cur.index === i ? { 'data-ct-mark': '', 'data-ct-on': '' } : { 'data-ct-mark': '' };
}

export interface ChartFrameProps {
  cursor: ChartCursor;
  /** Accessible name of the chart group (the SVG inside keeps its own detailed label). */
  label: string;
  /** Width and height of the SVG viewBox (anchors are given in these units). */
  vbW: number;
  vbH: number;
  /** Tip of the current cursor index, or null. */
  tip: TipData | null;
  /** Mark of the current cursor index in viewBox units (the tip never covers it). */
  anchor: Box | null;
  class?: string;
  children: ComponentChildren;
}

const TONE_CLASS: Record<string, string> = {
  lp: 'is-lp',
  gp: 'is-gp',
  good: 'is-good',
  warn: 'is-warn',
  muted: 'is-muted',
  blue: 'is-blue',
  teal: 'is-teal',
  violet: 'is-violet',
};

export function ChartFrame(p: ChartFrameProps): JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState('');
  const liveTimer = useRef<number | null>(null);
  const { cursor } = p;

  // place the tip before paint: measure the SVG box in the frame and the tip itself
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const tipEl = tipRef.current;
    if (!frame || !tipEl || !p.anchor) return;
    const svg = frame.querySelector('svg[data-ct-svg]') ?? frame.querySelector('svg');
    if (!svg) return;
    const fr = frame.getBoundingClientRect();
    const sr = svg.getBoundingClientRect();
    const sx = p.vbW > 0 ? sr.width / p.vbW : 1;
    const sy = p.vbH > 0 ? sr.height / p.vbH : 1;
    const a: Box = {
      x: sr.left - fr.left + p.anchor.x * sx,
      y: sr.top - fr.top + p.anchor.y * sy,
      w: p.anchor.w * sx,
      h: p.anchor.h * sy,
    };
    const docked = fr.width < 480;
    tipEl.style.width = docked ? `${fr.width}px` : '';
    const pos = placeTip(
      a,
      { w: tipEl.offsetWidth, h: tipEl.offsetHeight },
      {
        w: fr.width,
        h: fr.height,
      },
    );
    tipEl.style.transform = `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px)`;
    tipEl.dataset.docked = pos.docked ? 'true' : 'false';
  });

  // a tap outside closes a pinned tip
  useEffect(() => {
    if (!cursor.pinned) return;
    const onDown = (e: PointerEvent) => {
      const frame = frameRef.current;
      if (frame && !frame.contains(e.target as Node)) cursor.set(null);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [cursor.pinned]);

  useEffect(
    () => () => {
      if (liveTimer.current !== null) window.clearTimeout(liveTimer.current);
    },
    [],
  );

  const hitIndex = (e: Event): number | null => {
    const el = (e.target as Element | null)?.closest?.('[data-ct-i]');
    if (!el) return null;
    const i = Number(el.getAttribute('data-ct-i'));
    return Number.isFinite(i) ? i : null;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || cursor.pinned) return;
    cursor.set(hitIndex(e));
  };
  // click, not pointerdown: a tap that starts a scroll must not pin a tip
  const onClick = (e: MouseEvent) => {
    const i = hitIndex(e);
    if (i === null) {
      cursor.set(null);
      return;
    }
    // a second tap on the pinned mark closes it
    if (cursor.pinned && cursor.index === i) cursor.set(null);
    else cursor.set(i, true);
  };
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' && !cursor.pinned) cursor.set(null);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (cursor.index !== null) {
        cursor.set(null);
        e.preventDefault();
      }
      return;
    }
    const next = stepCursor(cursor.index, e.key, cursor.count);
    if (next === undefined) return;
    e.preventDefault();
    cursor.set(next, true);
    if (liveTimer.current !== null) window.clearTimeout(liveTimer.current);
    liveTimer.current = window.setTimeout(() => {
      liveTimer.current = null;
      const el = frameRef.current?.querySelector('.ct-tip');
      setLive(el?.getAttribute('data-say') ?? '');
    }, 250);
  };
  const onBlur = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    if (!to || !frameRef.current?.contains(to)) {
      if (cursor.index !== null) cursor.set(null);
      setLive('');
    }
  };

  const tip = cursor.index !== null && p.tip ? p.tip : null;
  return (
    <div
      ref={frameRef}
      class={`ct-frame ${p.class ?? ''}`}
      tabIndex={0}
      role="group"
      aria-roledescription={t('chart.role')}
      aria-label={`${p.label} ${t('chart.keys')}`}
      data-ct-active={tip ? '' : undefined}
      onPointerMove={onPointerMove}
      onClick={onClick}
      onPointerLeave={onPointerLeave}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      {p.children}
      {tip && (
        <div ref={tipRef} class="ct-tip" aria-hidden="true" data-say={tipSpeech(tip)}>
          <p class="ct-tip-title">{tip.title}</p>
          <dl class="ct-tip-rows">
            {tip.rows.map((r, i) => (
              <div key={i} class="ct-tip-row">
                <dt>{r.label}</dt>
                <dd class={r.tone ? TONE_CLASS[r.tone] : undefined}>{r.value}</dd>
              </div>
            ))}
          </dl>
          {tip.derivation && <p class="ct-tip-derive">{tip.derivation}</p>}
        </div>
      )}
      <p class="sr-only" aria-live="polite">
        {live}
      </p>
    </div>
  );
}

/** Transparent hit rect for mark `i` (at least `min` px wide, centred on the mark). */
export function HitRect(p: {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  min?: number;
}): JSX.Element {
  const min = p.min ?? 24;
  const w = Math.max(min, p.w);
  return (
    <rect
      class="ct-hit"
      data-ct-i={p.i}
      x={p.x - (w - p.w) / 2}
      y={p.y}
      width={w}
      height={Math.max(1, p.h)}
    />
  );
}

/** A callout that points into the chart: dot on the target, leader, glass label. */
export function ChartCallout(p: {
  c: CalloutLayout;
  /** Test hook and key, e.g. «leverage». */
  id: string;
  tone?: 'default' | 'warn';
}): JSX.Element {
  const { c } = p;
  const [x1, y1, x2, y2] = c.line;
  return (
    <g
      class={`ct-callout ${p.tone === 'warn' ? 'is-warn' : ''}`}
      data-callout={p.id}
      aria-hidden="true"
    >
      <line class="ct-callout-line" x1={x1} y1={y1} x2={x2} y2={y2} />
      <circle class="ct-callout-dot" cx={c.tx} cy={c.ty} r={2.5} />
      <rect
        class="ct-callout-box"
        x={c.box.x}
        y={c.box.y}
        width={c.box.w}
        height={c.box.h}
        rx={8}
      />
      {c.lines.map((ln, k) => (
        <text key={k} class="ct-callout-text" x={c.box.x + 9} y={c.box.y + 17 + k * 16}>
          {ln}
        </text>
      ))}
    </g>
  );
}
