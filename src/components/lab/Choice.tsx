/**
 * Glass chips on the dark stage: scenario buttons (aria-pressed) and segmented toggles
 * (radiogroup semantics via aria-pressed buttons, one active).
 *
 * Segmented: one white pill lies behind the buttons and slides with the spring to the active one
 * (measured from the button, also after a resize; before hydration the pressed button carries the
 * white itself). Chips: a short press scale. With `custom`, a quiet «Eigene Einstellung» tag and
 * a button «Alles zurücksetzen» follow the row when no scenario matches the sliders (outside the
 * group: they are not scenario buttons). Reduced motion: no slide, no scale.
 */
import type { JSX } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { lab as labDict } from '@/i18n/dict/lab';
import { translator } from '@/i18n/types';

const t = translator(labDict, 'de');

export interface ChoiceItem<T extends string> {
  id: T;
  label: string;
  /** Optional title (tooltip) with a short explanation. */
  title?: string;
}

export interface ChoiceProps<T extends string> {
  items: ChoiceItem<T>[];
  /** Active id, or null when no scenario matches the current sliders. */
  value: T | null;
  onChange: (id: T) => void;
  label: string;
  /** "chips" = scenario row (wraps), "segmented" = compact toggle. */
  variant?: 'chips' | 'segmented';
  /** Light variant for use outside the dark stage. */
  light?: boolean;
  size?: 'sm' | 'md';
  /** Scenario row: show «Eigene Einstellung» when no chip matches (value null). */
  custom?: boolean;
  /** With `custom`: a button «Alles zurücksetzen» next to the tag (back to the base case). */
  onReset?: () => void;
}

interface Pill {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Position of the pressed button inside the segmented control (null: none pressed). */
function usePill(ref: { current: HTMLDivElement | null }, on: boolean, key: unknown): Pill | null {
  const [pill, setPill] = useState<Pill | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const measure = () => {
      const b = el.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!b) {
        setPill(null);
        return;
      }
      const next = { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight };
      setPill((prev) =>
        prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h
          ? prev
          : next,
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll('button').forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  }, [on, key]);
  return pill;
}

export function Choice<T extends string>(p: ChoiceProps<T>): JSX.Element {
  const seg = p.variant === 'segmented';
  const ref = useRef<HTMLDivElement>(null);
  const pill = usePill(ref, seg, `${p.value}|${p.items.map((i) => i.label).join('|')}`);
  const cls = [
    seg ? 'lab-seg' : 'lab-chips',
    p.light ? 'is-light' : '',
    p.size === 'sm' ? 'is-sm' : '',
    pill ? 'has-pill' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const custom = p.custom && p.value === null;
  const group = (
    <div class={cls} role="group" aria-label={p.label} ref={ref}>
      {pill && (
        <span
          class="lab-seg-pill"
          aria-hidden="true"
          style={{
            width: `${pill.w}px`,
            height: `${pill.h}px`,
            transform: `translate(${pill.x}px, ${pill.y}px)`,
          }}
        />
      )}
      {p.items.map((it) => (
        <button
          key={it.id}
          type="button"
          class="lab-chip"
          aria-pressed={p.value === it.id}
          title={it.title}
          onClick={() => p.onChange(it.id)}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
  if (!p.custom) return group;
  return (
    <>
      {group}
      {custom && (
        <span class="lab-custom">
          <span class="lab-custom-tag">{t('lab.custom')}</span>
          {p.onReset && (
            <button type="button" class="lab-custom-reset" onClick={p.onReset}>
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M3.2 8.2A4.8 4.8 0 1 0 5 4.4M3 2.6v2.9h2.9"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              {t('lab.resetAll')}
            </button>
          )}
        </span>
      )}
    </>
  );
}
