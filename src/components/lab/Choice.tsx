/**
 * Glass chips on the dark stage: scenario buttons (aria-pressed) and segmented toggles
 * (radiogroup semantics via aria-pressed buttons, one active).
 */
import type { JSX } from 'preact';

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
}

export function Choice<T extends string>(p: ChoiceProps<T>): JSX.Element {
  const cls = [
    p.variant === 'segmented' ? 'lab-seg' : 'lab-chips',
    p.light ? 'is-light' : '',
    p.size === 'sm' ? 'is-sm' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div class={cls} role="group" aria-label={p.label}>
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
}
