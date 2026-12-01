/** Module pages must load the CSS of every lab and figure (see src/pages/module/[slug]/[section].astro). */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('lab styles on module pages', () => {
  const page = readFileSync(join(process.cwd(), 'src/pages/module/[slug]/[section].astro'), 'utf8');
  const files = readdirSync(join(process.cwd(), 'src/styles/labs')).filter((f) =>
    f.endsWith('.css'),
  );
  it.each(files)('%s is imported by the module page', (f) => {
    expect(page).toContain(`import '@/styles/labs/${f}';`);
  });
});
