/** Feedback on a student's working comes in their language, not only the buttons around it. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { loadLocale } from '@/i18n';

await loadLocale('zh-Hans');
const { MECHANISMS } = await import('@/data/mechanisms');
const { checkEquation, equationTargets, stepTerms } = await import('@/engine/derive');
const { solveFormula } = await import('@/engine/formula');
const { formulaById } = await import('@/engine/formulas');
const ops = await import('@/engine/ops');
const { qty } = await import('@/engine/quantity');

/** English words left in a message, apart from the maths and the units in it. */
const english = (s: string) => s.replace(/\$[^$]*\$/g, '').match(/[A-Za-z]{4,}/g) ?? [];
const messageOf = (r: { ok: true } | { ok: false; error: { message: string } }) => (r.ok ? 'no error' : r.error.message);

it('corrects a mechanism equation', () => {
  const seen = new Set<string>();
  for (const m of MECHANISMS) {
    const count = stepTerms(m).length;
    for (const choice of m.challenges)
      for (const target of equationTargets(m, choice))
        for (const c of [-3, -1, 0, 1, 3]) for (const issue of checkEquation(m, target, Array(count).fill(c))) seen.add(issue.message);
  }
  expect(seen.size).toBeGreaterThan(20);
  expect([...seen].filter((s) => english(s).length)).toEqual([]);
});

it('explains temperatures that cannot be combined', () => {
  const T = qty(298, 'K', 'abs-temp');
  const dT = qty(5, 'K', 'delta-temp');
  for (const r of [ops.add(T, T), ops.sub(dT, T), ops.scale(T, 2)]) expect(english(messageOf(r))).toEqual([]);
});

it('gives limits and warnings on a formula', () => {
  const approx = solveFormula(formulaById.get('weak-acid-approx')!, 'H', { Ka: qty(0.01, '1'), c: qty(0.01, 'mol/dm3') });
  if (!approx.ok) throw new Error(approx.error.message);
  expect(approx.value.warnings.length).toBeGreaterThan(0);
  expect(approx.value.warnings.flatMap(english)).toEqual([]);
  const purity = formulaById.get('percentage-purity')!;
  const limit = solveFormula(
    purity,
    'P',
    Object.fromEntries(purity.vars.filter((v) => v.sym !== 'P').map((v, i) => [v.sym, qty(i ? 1 : 2, 'g')])),
  );
  expect(messageOf(limit)).toContain('纯物质');
  // The variable's name stays in English, like the formulas.
  expect(english(messageOf(limit).replace('Purity', ''))).toEqual([]);
});

it('has no refusal written without tr', () => {
  const files = readdirSync('src/engine', { recursive: true, encoding: 'utf8' }).filter(
    (f) => f.endsWith('.ts') && !f.endsWith('template.ts'),
  );
  const bare = files.flatMap((f) =>
    [...readFileSync(join('src/engine', f), 'utf8').matchAll(/\bfail\(\s*'[a-z-]+',\s*(['"`][^\n]*)/g)].map((m) => `${f}: ${m[1]}`),
  );
  // These name a mistake in a question's own data, so no student sees them.
  expect(bare.filter((b) => !/Unknown formula|unresolved|Step \$\{node/.test(b))).toEqual([]);
});
