/**
 * `npm run lint:content`: checks every text file under src/ (docs/MASTER_PROMPT.md §2).
 * Rules in scripts/lib/content-lint.ts. Exit code 1 on any finding.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { lintFile, type LintIssue } from './lib/content-lint';

const ROOT = process.cwd();
const EXT = /\.(astro|tsx?|mdx?|json|css|svg)$/;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (EXT.test(name)) out.push(p);
  }
  return out;
}

const block = JSON.parse(readFileSync(join(ROOT, 'docs/input/blocklist-sha256.json'), 'utf8')) as {
  hashes: string[];
};
const hashes = new Set(block.hashes);

const files = walk(join(ROOT, 'src'));
const issues: LintIssue[] = [];
for (const f of files) {
  issues.push(...lintFile(relative(ROOT, f), readFileSync(f, 'utf8'), { hashes }));
}

if (issues.length) {
  for (const i of issues) console.error(`${i.file}:${i.line}  [${i.rule}] ${i.message}`);
  console.error(`\nlint:content: ${issues.length} finding(s) in ${files.length} files.`);
  process.exit(1);
}
console.log(`lint:content: ${files.length} files, no findings.`);
