import katex from 'katex';
import 'katex/contrib/mhchem';
import { describe, expect, it } from 'vitest';
import { checkAnswer } from '@/engine/check';
import { OLYMPIADS, paperCredit, type PaperProblem } from '@/engine/paper';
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

  it('credit the volume each year is taken from', () => {
    expect(paperCredit(1968)).toMatch(/Volume 1”.*Bratislava, 2008/);
    expect(paperCredit(1988)).toBe(paperCredit(1968));
    expect(paperCredit(1989)).toMatch(/Volume 2”.*Bratislava, 2009/);
    expect(paperCredit(2008)).toBe(paperCredit(1989));
    expect(paperCredit(2009)).toMatch(/Volume 3”.*Bratislava, 2014/);
    expect(paperCredit(2013)).toBe(paperCredit(2009));
    expect(paperCredit(2019)).toMatch(/Series 5”.*Bratislava, 2026/);
    // A year from a volume whose terms nobody has checked has no credit, so it cannot be shown.
    expect(() => paperCredit(2016)).toThrow();
    for (const p of problems) {
      expect(OLYMPIADS[p.year], p.id).toBeDefined();
      expect(() => paperCredit(p.year), p.id).not.toThrow();
    }
  });

  it('make every percentage, mass, volume and amount in a question a chip', () => {
    // A number typed into the text cannot be used, and a student may need it for a route other than ours.
    const NOT_DATA: Record<string, string> = {
      'icho-1978-2-1': 'the definition of a degree of hardness',
      'icho-2019-4-1a': 'a limit on the impurities, which the question says to neglect',
    };
    const typed = problems
      .flatMap((p) => p.tasks)
      .filter((t) => !NOT_DATA[t.id])
      .flatMap((t) => {
        const text = t.wordings[0]!.replace(/\\ce\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
        const found = text.match(/\d[\d.]*(?:\\?%| percent| litres?|\\[ ,]\\mathrm\{(?:[mk]?g|[cd]?m\^3|m?mol)\})/g);
        return found ? [`${t.id}: ${found.join(', ')}`] : [];
      });
    expect(typed).toEqual([]);
  });

  it('compare with the official answer closely enough to notice one half or twice as big', () => {
    const blind = problems.flatMap((p) =>
      p.tasks.flatMap((t) => {
        const r = instantiate(t, 1);
        if (!r.ok) throw new Error(r.error.message);
        const ours = fromSI(r.value.expected.value, t.answer.unit, r.value.expected.kind);
        const { value, within = 0.02 } = p.official[t.id]!;
        return relClose(ours / 2, value, within) && relClose(ours * 2, value, within) ? [t.id] : [];
      }),
    );
    expect(blind).toEqual([]);
  });

  it.runIf(!only || only === '1977')('1977 task 6.1 gives the volume its own numbers do, a tenth of the printed one', () => {
    const p = problems.find((x) => x.id === 'icho-1977-6')!;
    const r = instantiate(p.tasks[0]!, 1);
    if (!r.ok) throw new Error(r.error.message);
    const V = fromSI(r.value.expected.value, 'cm3');
    // 50 cm³ × 0.1 less 16 cm³ × 0.15 is 2.6 mmol, at 20 °C and 102 658 Pa. The solution prints 617 cm³.
    expect(V).toBeCloseTo(((2.6e-3 * 8.314 * 293.15) / 102658) * 1e6, 1);
    expect(relClose(V * 10, 617, 0.001)).toBe(true);
    expect(p.official['icho-1977-6-1']!.within ?? 0.02).toBeLessThanOrEqual(0.02);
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
