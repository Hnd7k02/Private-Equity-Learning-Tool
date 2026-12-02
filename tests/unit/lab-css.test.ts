/**
 * Island CSS is not propagated when an island sits inside content-collection MDX, so every
 * figure wrapper (.astro) must import the CSS files its island imports.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const dirs = ['src/components/figures', 'src/components/figures/labs'];
const wrappers = dirs.flatMap((d) =>
  readdirSync(join(ROOT, d))
    .filter((f) => f.endsWith('.astro'))
    .map((f) => join(d, f)),
);

describe('figure wrappers import their island CSS', () => {
  it.each(wrappers)('%s', (w) => {
    const src = readFileSync(join(ROOT, w), 'utf8');
    for (const m of src.matchAll(/from '@\/components\/islands\/([\w-]+)(?:\.tsx)?'/g)) {
      const island = join(ROOT, 'src/components/islands', `${m[1]}.tsx`);
      if (!existsSync(island)) continue;
      const css = [
        ...readFileSync(island, 'utf8').matchAll(/^import '(@\/styles\/[^']+\.css)';/gm),
      ];
      for (const c of css) expect(src, `${w} must import ${c[1]}`).toContain(`import '${c[1]}';`);
    }
  });
});
