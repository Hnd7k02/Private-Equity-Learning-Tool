/**
 * All lab figures by id (src/components/figures/labs/{id}.astro), for /labore/{id}/ and the
 * overview. A test checks that every lab in src/data/labs.ts has a figure.
 */
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

const files = import.meta.glob<{ default: AstroComponentFactory }>('../figures/labs/*.astro', {
  eager: true,
});

export const LAB_FIGURES: Record<string, AstroComponentFactory> = {};
for (const [path, mod] of Object.entries(files)) {
  const id = path.replace(/^.*\//, '').replace(/\.astro$/, '');
  LAB_FIGURES[id] = mod.default;
}
