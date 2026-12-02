/**
 * FLIP helper (gallery cards, heatmap rows, matrix bubbles): capture the positions right before a
 * state change, then animate every element from its old to its new place after the DOM update.
 * Elements carry `data-flip="<key>"`; the key, not the DOM order, ties old and new place, so a
 * keyed list may reorder freely. `capture()` reads the *visual* place (running animations
 * included), so a second change mid-flight continues from where the element is now. New
 * elements fade in. Nothing moves with prefers-reduced-motion. Browser-only (Web Animations
 * API); a no-op where it is missing. Only `transform` and `opacity` animate.
 */
type Pos = { x: number; y: number };

export interface FlipOptions {
  /** CSS easing (default: a soft ease-out). */
  easing?: string;
  /** Delay per element in ms (e.g. a stagger by target order). */
  delay?: (el: HTMLElement) => number;
  /** Called for every element that moves (e.g. to raise it above the others). */
  onMove?: (el: HTMLElement, dx: number, dy: number) => void;
}

export interface Flip {
  capture(root: Element | null): void;
  play(root: Element | null, reduced: boolean): void;
}

export const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

const FLIP_ID = 'dp-flip';

function measure(root: Element | null): Map<string, Pos> {
  const out = new Map<string, Pos>();
  if (!root) return out;
  root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    const r = el.getBoundingClientRect();
    out.set(el.dataset.flip ?? '', { x: r.left, y: r.top });
  });
  return out;
}

/**
 * The spring easing of the design tokens (`--dp-spring`, a CSS linear() curve), where the
 * browser supports linear(); otherwise the soft ease-out.
 */
export function springEasing(): string {
  if (typeof document === 'undefined' || typeof CSS === 'undefined') return EASE_OUT;
  if (!CSS.supports?.('transition-timing-function', 'linear(0, 1)')) return EASE_OUT;
  const v = getComputedStyle(document.documentElement)
    .getPropertyValue('--dp-spring')
    .replace(/\s+/g, ' ')
    .trim();
  return v.startsWith('linear(') ? v : EASE_OUT;
}

/** Spring duration from the tokens (`--dp-spring-ms`, 0 with reduced motion). */
export function springMs(fallback = 680): number {
  if (typeof document === 'undefined') return fallback;
  return parseTime(
    getComputedStyle(document.documentElement).getPropertyValue('--dp-spring-ms'),
    fallback,
  );
}

/** CSS time in ms: "680ms" → 680, "0.68s" (registered properties compute to s) → 680. */
export function parseTime(v: string, fallback: number): number {
  const m = /^\s*(-?[\d.]+)\s*(ms|s)?\s*$/i.exec(v);
  if (!m) return fallback;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return fallback;
  return m[2]?.toLowerCase() === 's' ? n * 1000 : n;
}

export function createFlip(duration = 520, opts: FlipOptions = {}): Flip {
  let prev: Map<string, Pos> | null = null;
  return {
    capture(root) {
      prev = measure(root);
    },
    play(root, reduced) {
      const before = prev;
      prev = null;
      if (!root || !before || reduced) return;
      const els = [...root.querySelectorAll<HTMLElement>('[data-flip]')];
      // Stop earlier flights first, so the new places are measured without their transforms.
      for (const el of els) {
        el.getAnimations?.().forEach((a) => {
          if (a.id === FLIP_ID) a.cancel();
        });
      }
      const easing = opts.easing ?? EASE_OUT;
      for (const el of els) {
        if (typeof el.animate !== 'function') continue;
        const key = el.dataset.flip ?? '';
        const r = el.getBoundingClientRect();
        const p = before.get(key);
        if (!p) {
          const a = el.animate(
            [
              { opacity: 0, transform: 'scale(0.97)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: duration * 0.7, easing: 'ease-out' },
          );
          a.id = FLIP_ID;
          continue;
        }
        const dx = p.x - r.left;
        const dy = p.y - r.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
        opts.onMove?.(el, dx, dy);
        const a = el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration, easing, delay: opts.delay?.(el) ?? 0, fill: 'backwards' },
        );
        a.id = FLIP_ID;
      }
    },
  };
}
