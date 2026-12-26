import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

/** Every module of ours a file needs to run, following its imports (type-only ones are gone by then). */
function needs(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, from] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)(?:[^'";]*?from\s+)?'([^']+)'/gm)) {
    const base = from!.startsWith('@/') ? join('src', from!.slice(2)) : from!.startsWith('.') ? join(dirname(file), from!) : '';
    const found = base && ['.ts', '.tsx', '/index.ts', '/index.tsx'].map((e) => base + e).find((p) => existsSync(p));
    if (found) needs(found, seen);
  }
  return seen;
}

it('the demo needs nothing that the offline copy leaves out', () => {
  // vite.config.ts: globIgnores.
  const [, names] = /assets\/\{([\w,]+)\}-\*\.js/.exec(readFileSync('vite.config.ts', 'utf8'))!;
  const files = [...needs(join('src', 'features', 'demo', 'Demo.tsx'))];
  expect(files.length).toBeGreaterThan(10);
  expect(files.filter((f) => names!.split(',').some((n) => f.endsWith(`/${n}.tsx`)))).toEqual([]);
});
