import katex from 'katex';
import 'katex/contrib/mhchem';
import { describe, expect, it } from 'vitest';
import { checkAnswer } from '@/engine/check';
import type { PaperProblem } from '@/engine/paper';
import { fromSI } from '@/engine/quantity';
import { instantiate, PLACEHOLDER, relClose } from '@/engine/template';

/** One paper alone: PAPER=2022 npx vitest run tests/papers.test.ts */
const only = process.env.PAPER;
const files = import.meta.glob<{ default: PaperProblem[] }>('../src/data/templates/papers/icho-*.ts');
const loaded = await Promise.all(
  Object.entries(files)
    .filter(([path]) => !only || path.includes(only))
    .map(([, load]) => load()),
);
const problems = loaded.flatMap((m) => m.default);

const MATH_IN_PROSE = /[Δ⇌→←⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉×÷°=^_√½±≈≤≥−α-ωΑ-Ω]/;
function goodMaths(text: string) {
  const parts = text.split('$');
  expect(parts.length % 2, `unbalanced $ in: ${text}`).toBe(1);
  parts.forEach((part, i) => {
    if (i % 2) expect(() => katex.renderToString(part.replace(PLACEHOLDER, '1'), { throwOnError: true }), part).not.toThrow();
    else expect(part.match(MATH_IN_PROSE)?.[0], `maths outside $…$ in: ${part}`).toBeUndefined();
  });
}

describe('past IChO papers', () => {
  it('have unique ids, in the paper’s order', () => {
    const ids = problems.flatMap((p) => p.tasks.map((t) => t.id));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of problems) for (const t of p.tasks) expect(t.id.startsWith(`${p.id}-`), t.id).toBe(true);
  });

  for (const p of problems) {
    it(`${p.id}: the stem reads properly and has no placeholders`, () => {
      const { intro } = p.tasks[0]!.caseStudy!;
      expect(intro).not.toMatch(new RegExp(PLACEHOLDER.source));
      goodMaths(intro);
    });

    for (const t of p.tasks)
      it(`${t.id}: agrees with the official answer`, () => {
        const r = instantiate(t, 1);
        if (!r.ok) throw new Error(r.error.message);
        const inst = r.value;
        const official = p.official[t.id]!;
        const ours = fromSI(inst.expected.value, t.answer.unit, inst.expected.kind);
        expect(relClose(ours, official.value, official.within ?? 0.02), `ours ${ours}, official ${official.value}`).toBe(true);
        // A looser match than 2% needs a reason.
        if ((official.within ?? 0) > 0.02) expect(official.note, t.id).toBeTruthy();
        expect(checkAnswer(t, inst, inst.expected, Object.values(inst.referenceValues)).correct).toBe(true);
        // Every value is told in the text, none is changed by rounding, and nothing is left unfilled.
        expect(inst.tagged.untold).toEqual([]);
        expect(inst.text).not.toMatch(new RegExp(PLACEHOLDER.source));
        for (const g of inst.givens) {
          const spec = t.params[g.key]!;
          expect(fromSI(g.q.value, spec.unit, g.q.kind), `${t.id} ${g.key}: too few significant figures`).toBeCloseTo(
            spec.choices![0]!,
            12,
          );
        }
        goodMaths(t.wordings[0]!);
        goodMaths(t.explanation);
      });
  }
});
