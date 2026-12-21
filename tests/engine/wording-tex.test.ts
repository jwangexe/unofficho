import katex from 'katex';
import 'katex/contrib/mhchem';
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, CASE_STUDIES, CASE_PARTS } from '@/data/templates';
import { formatNumberTex } from '@/engine/format';
import { qty } from '@/engine/quantity';
import { fillText, PLACEHOLDER } from '@/engine/template';

/**
 * Maths in calculation questions is LaTeX in $…$: symbols, equations, numbers and units.
 * These characters only ever belong to maths, so finding one in the prose means a part was
 * left out of the $…$.
 */
const MATH_IN_PROSE = /[Δ⇌→←⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺₀₁₂₃₄₅₆₇₈₉×÷°=^_√½±≈≤≥−α-ωΑ-Ω]/;

/** Every text a student reads in a calculation question: wordings, case-study stems and explanations. */
const texts = [
  ...[...ALL_TEMPLATES, ...CASE_PARTS].flatMap((t) => [
    ...t.wordings.map((w, i) => ({ where: `${t.id} wording ${i + 1}`, text: w })),
    { where: `${t.id} explanation`, text: t.explanation },
  ]),
  ...CASE_STUDIES.map((c) => ({ where: `${c.id} intro`, text: c.parts[0]!.caseStudy!.intro })),
];

describe('maths in question text', () => {
  for (const { where, text } of texts) {
    it(where, () => {
      const parts = text.split('$');
      expect(parts.length % 2, `unbalanced $ in: ${text}`).toBe(1);
      parts.forEach((part, i) => {
        if (i % 2) {
          const tex = part.replace(PLACEHOLDER, '1');
          expect(() => katex.renderToString(tex, { throwOnError: true }), `bad LaTeX: ${part}`).not.toThrow();
        } else {
          expect(part.match(MATH_IN_PROSE)?.[0], `maths outside $…$ in: ${part}`).toBeUndefined();
        }
      });
    });
  }
});

describe('filling placeholders', () => {
  const givens = [
    { key: 'dH', label: 'ΔH', q: qty(-92.4, 'kJ/mol'), sig: 3 },
    { key: 'K', label: 'K', q: qty(1.8e-5, '1'), sig: 2 },
  ];

  it('sets a value in the prose as its own maths, and one inside $…$ as LaTeX', () => {
    expect(fillText('At {K}, find it.', givens)).toBe('At $1.8 \\times 10^{-5}$, find it.');
    expect(fillText('$\\Delta H = {dH}$', givens)).toBe('$\\Delta H = -92.4\\,\\mathrm{kJ\\,mol^{-1}}$');
  });

  it('leaves LaTeX braces alone, even when they hold a given key', () => {
    expect(fillText('$\\mathrm{K} = {K}$', givens)).toBe('$\\mathrm{K} = 1.8 \\times 10^{-5}$');
  });

  it('formats numbers as LaTeX', () => {
    expect(formatNumberTex(-33.3066)).toBe('-33.3');
    expect(formatNumberTex(6.02e23, 3)).toBe('6.02 \\times 10^{23}');
  });
});
