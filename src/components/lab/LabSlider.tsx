/**
 * Lab slider 2.0 for the dark stage: label and mono value on top, a 44 px rail with a track that
 * fills in the family colour up to the thumb centre, ruler ticks, landmark marks and zones from
 * the lab, a notch at the base value, a value bubble while dragging, and a reset to the base
 * (double click on the rail or the visible reset button next to the value).
 *
 * The native range input stays the only interactive part: it lies transparent over the rail, so
 * arrow keys, Home/End, screen readers (label, aria-valuetext) and touch behave as before. Every
 * visual part is a sibling span driven by one custom property `--p` (0..1, sliderGeometry.ts).
 * A value change that does not come from this slider (scenario chip, reset) glides with the spring;
 * input from the slider itself follows at once (D-42). Reduced motion: no glide, no bubble motion.
 */
import type { JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { sinceSlide, usePrefersReducedMotion } from '@/components/ui/hooks';
import { lab as labDict } from '@/i18n/dict/lab';
import { translator } from '@/i18n/types';
import {
  autoTicks,
  layoutMarkLabels,
  monoWidth,
  sliderShare,
  thumbCenter,
  valueAt,
  HIT,
  type MarkLabel,
} from './sliderGeometry';

const t = translator(labDict, 'de');

export interface SliderMark {
  value: number;
  /** Short label under the rail (at most three labels per slider are shown). */
  label?: string;
  /** 'landmark' draws a taller, brighter tick (default when a label is given). */
  kind?: 'tick' | 'landmark';
}

export interface SliderZone {
  from: number;
  to: number;
  /** Label under the rail, at the zone start. */
  label?: string;
  tone?: 'warn' | 'info';
}

export interface LabSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Visible value text with unit, e.g. fmtPct(0.08) or "5 Jahre". */
  valueText: string;
  onInput: (v: number) => void;
  disabled?: boolean;
  /** Optional hint under the slider. */
  hint?: string;
  /** Value of the base case: draws the notch, enables double-click and the reset button. */
  base?: number;
  /** Formatted base value, e.g. "5.0×" (for the notch label and the reset button name). */
  baseText?: string;
  /** Landmarks computed by the lab (e.g. «= Einstieg»). */
  marks?: SliderMark[];
  /** Bands on the track (e.g. «hoher Hebel»). */
  zones?: SliderZone[];
  /** Ruler ticks: true (default) = automatic, false = none, or explicit values. */
  ticks?: boolean | number[];
}

/** Rail width in px (ResizeObserver); 280 before mount. */
function useRailWidth(ref: { current: HTMLElement | null }): number {
  const [w, setW] = useState(280);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth || 280);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((es) => {
      const cw = es[0]?.contentRect.width;
      if (cw) setW((prev) => (Math.abs(prev - cw) > 0.5 ? cw : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return w;
}

const near = (a: number, b: number, step: number) => Math.abs(a - b) < step / 2;

export function LabSlider(p: LabSliderProps): JSX.Element {
  const rm = usePrefersReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const width = useRailWidth(rail);
  const share = (v: number) => sliderShare(v, p.min, p.max);
  const pos = sliderShare(p.value, p.min, p.max);

  // input on a slider (this one or another one that moves it) follows at once; any other change
  // of the value (scenario chip, reset) glides with the spring
  const prev = useRef(p.value);
  const [glide, setGlide] = useState(false);
  useLayoutEffect(() => {
    if (prev.current === p.value) return;
    prev.current = p.value;
    if (rm || sinceSlide() < 300) {
      setGlide(false);
      return;
    }
    setGlide(true);
    const id = setTimeout(() => setGlide(false), 720);
    return () => clearTimeout(id);
  }, [p.value, rm]);

  // the bubble: while the pointer drags, and briefly after a key press
  const [active, setActive] = useState(false);
  const [flash, setFlash] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!active) return;
    const end = () => setActive(false);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    return () => {
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
    };
  }, [active]);
  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab' || e.key === 'Shift') return;
    setFlash(true);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(false), 900);
  };

  const hasBase = p.base !== undefined && Number.isFinite(p.base);
  const atBase = !hasBase || near(p.value, p.base!, p.step);
  const reset = () => {
    if (!hasBase || p.disabled || atBase) return;
    p.onInput(p.base!);
  };

  const tickValues =
    p.ticks === false ? [] : Array.isArray(p.ticks) ? p.ticks : autoTicks(p.min, p.max, p.step);
  const marks = (p.marks ?? []).filter((m) => m.value >= p.min - 1e-9 && m.value <= p.max + 1e-9);
  const zones = (p.zones ?? [])
    .map((z) => ({ ...z, a: share(Math.min(z.from, z.to)), b: share(Math.max(z.from, z.to)) }))
    .filter((z) => z.b > z.a);

  // labels under the rail: landmarks first, then zones, the base label last
  const labels: (MarkLabel & { text: string; kind: string })[] = [];
  for (const m of marks) {
    if (!m.label) continue;
    labels.push({
      text: m.label,
      kind: 'mark',
      x: thumbCenter(share(m.value), width),
      w: monoWidth(m.label),
      prio: 3,
    });
  }
  for (const z of zones) {
    if (!z.label) continue;
    labels.push({
      text: z.label,
      kind: `zone tone-${z.tone ?? 'warn'}`,
      x: thumbCenter(z.a, width) + monoWidth(z.label) / 2,
      w: monoWidth(z.label),
      prio: 2,
    });
  }
  if (hasBase && p.baseText && !atBase) {
    const text = t('lab.slider.base', { v: p.baseText });
    labels.push({
      text,
      kind: 'base',
      x: thumbCenter(share(p.base!), width),
      w: monoWidth(text),
      prio: 1,
    });
  }
  const shown = labels.slice(0, 4);
  const lefts = layoutMarkLabels(shown, width);
  const hasRow = labels.length > 0 || hasBase;

  const cls = ['lab-slider', p.disabled ? 'is-disabled' : '', hasRow ? 'has-marks' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <div
      class={cls}
      style={{ '--p': pos.toFixed(5) }}
      data-glide={glide ? '' : undefined}
      data-active={!p.disabled && (active || flash) ? '' : undefined}
      data-modified={atBase ? undefined : ''}
      data-base={atBase ? undefined : p.baseText}
    >
      <label for={p.id} class="lab-slider-label">
        {p.label}
      </label>
      <span class="lab-slider-value" aria-hidden="true">
        {p.valueText}
      </span>
      <div
        class="lab-slider-rail"
        ref={rail}
        onDblClick={hasBase ? reset : undefined}
        data-edge={pos < 0.12 ? 'start' : pos > 0.88 ? 'end' : undefined}
      >
        <span class="lab-slider-track" aria-hidden="true" />
        {zones.map((z, i) => (
          <span
            key={`z${i}`}
            class={`lab-slider-zone tone-${z.tone ?? 'warn'}`}
            style={{ '--a': z.a.toFixed(5), '--b': z.b.toFixed(5) }}
            aria-hidden="true"
          />
        ))}
        <span class="lab-slider-fill" aria-hidden="true" />
        {tickValues.map((v) => (
          <span
            key={`t${v}`}
            class="lab-slider-tick"
            style={{ '--t': share(v).toFixed(5) }}
            aria-hidden="true"
          />
        ))}
        {marks.map((m, i) => (
          <span
            key={`m${i}`}
            class={`lab-slider-tick is-${m.kind ?? (m.label ? 'landmark' : 'tick')}`}
            style={{ '--t': share(m.value).toFixed(5) }}
            aria-hidden="true"
          />
        ))}
        {hasBase && (
          <span
            class="lab-slider-base"
            style={{ '--t': share(p.base!).toFixed(5) }}
            aria-hidden="true"
          />
        )}
        <input
          ref={input}
          id={p.id}
          class="lab-range"
          type="range"
          min={p.min}
          max={p.max}
          step={p.step}
          value={p.value}
          disabled={p.disabled}
          aria-valuetext={p.valueText}
          onInput={(e) => p.onInput(Number((e.currentTarget as HTMLInputElement).value))}
          onPointerDown={(e) => {
            setActive(true);
            // iOS WebKit drags only from the native thumb and ignores a tap elsewhere on the rail:
            // the tap sets the value from the touch point (review I6). Chromium jumps on its own
            // to the same value.
            if (e.pointerType !== 'touch' || p.disabled) return;
            const r = (e.currentTarget as HTMLInputElement).getBoundingClientRect();
            const x = e.clientX - r.left;
            if (Math.abs(x - thumbCenter(share(p.value), r.width)) <= HIT / 2) return;
            const v = valueAt(x, r.width, p.min, p.max, p.step);
            if (v !== p.value) p.onInput(v);
          }}
          onKeyDown={onKey}
        />
        <span class="lab-slider-thumb" aria-hidden="true" />
        <span class="lab-slider-bubble" aria-hidden="true">
          {p.valueText}
        </span>
      </div>
      {hasBase && (
        <button
          type="button"
          class="lab-slider-reset"
          hidden={atBase || p.disabled}
          aria-label={t('lab.slider.reset', { label: p.label })}
          onClick={() => {
            reset();
            // the button hides at the base: focus goes back to the slider it belongs to
            input.current?.focus();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M3.2 8.2A4.8 4.8 0 1 0 5 4.4M3 2.6v2.9h2.9"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      )}
      {hasRow && (
        <div class="lab-slider-marks" aria-hidden="true">
          {shown.map((l, i) =>
            lefts[i] === null ? null : (
              <span
                key={l.text}
                class={`lab-slider-mark ${l.kind}`}
                style={{ left: `${lefts[i]}px` }}
              >
                {l.text}
              </span>
            ),
          )}
        </div>
      )}
      {p.hint && <span class="lab-slider-hint">{p.hint}</span>}
    </div>
  );
}
