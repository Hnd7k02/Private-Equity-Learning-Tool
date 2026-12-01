/**
 * FLIP helper for reordering lists (gallery cards, heatmap rows): capture the positions right
 * before a state change, then animate every element from its old to its new place after the
 * DOM update. Elements carry `data-flip="<key>"`. New elements fade in. Nothing moves with
 * prefers-reduced-motion. Browser-only (Web Animations API); a no-op where it is missing.
 */
type Pos = { x: number; y: number };

export interface Flip {
  capture(root: Element | null): void;
  play(root: Element | null, reduced: boolean): void;
}

function measure(root: Element | null): Map<string, Pos> {
  const out = new Map<string, Pos>();
  if (!root) return out;
  root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    const r = el.getBoundingClientRect();
    out.set(el.dataset.flip ?? '', { x: r.left, y: r.top });
  });
  return out;
}

export function createFlip(duration = 520): Flip {
  let prev: Map<string, Pos> | null = null;
  return {
    capture(root) {
      prev = measure(root);
    },
    play(root, reduced) {
      const before = prev;
      prev = null;
      if (!root || !before || reduced) return;
      root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
        if (typeof el.animate !== 'function') return;
        const key = el.dataset.flip ?? '';
        const r = el.getBoundingClientRect();
        const p = before.get(key);
        if (!p) {
          el.animate(
            [
              { opacity: 0, transform: 'scale(0.97)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: duration * 0.7, easing: 'ease-out' },
          );
          return;
        }
        const dx = p.x - r.left;
        const dy = p.y - r.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        });
      });
    },
  };
}
