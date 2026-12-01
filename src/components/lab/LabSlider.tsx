/**
 * Labelled range input for the dark lab stage: label left, mono value right, large thumb.
 * Arrow keys move it (native range input); the value text is announced via aria-valuetext.
 */
import type { JSX } from 'preact';

export interface LabSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Visible value text with unit, e.g. "8.0 %" or "5 Jahre". */
  valueText: string;
  onInput: (v: number) => void;
  disabled?: boolean;
  /** Optional hint under the slider. */
  hint?: string;
}

export function LabSlider(p: LabSliderProps): JSX.Element {
  const pct = ((p.value - p.min) / (p.max - p.min || 1)) * 100;
  return (
    <div class="lab-slider">
      <label for={p.id} class="lab-slider-label">
        <span>{p.label}</span>
        <span class="lab-slider-value" aria-hidden="true">
          {p.valueText}
        </span>
      </label>
      <input
        id={p.id}
        class="lab-range"
        type="range"
        min={p.min}
        max={p.max}
        step={p.step}
        value={p.value}
        disabled={p.disabled}
        aria-valuetext={p.valueText}
        style={{ '--fill': `${Math.max(0, Math.min(100, pct))}%` }}
        onInput={(e) => p.onInput(Number((e.currentTarget as HTMLInputElement).value))}
      />
      {p.hint && <span class="lab-slider-hint">{p.hint}</span>}
    </div>
  );
}
