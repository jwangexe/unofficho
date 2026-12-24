import katex from 'katex';
import 'katex/contrib/mhchem';
import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, CASE_PARTS } from '@/data/templates';
import { PAPER_TASKS } from '@/data/templates/papers';
import { BLANK, nameSpecies, reactionIn, speciesIn, speciesName, type Place } from '@/engine/species';

describe('reading a species from a label', () => {
  it.each([
    ['[SO₂]', 'SO₂', '\\ce{SO2}'],
    ['p(NH₃)', 'NH₃', '\\ce{NH3}'],
    ['n(H₂) at start', 'H₂', '\\ce{H2}'],
    ['[SO₃] = √(Kc[SO₂]²[O₂])', 'SO₃', '\\ce{SO3}'],
    ['c(Cu²⁺)', 'Cu²⁺', '\\ce{Cu^{2+}}'],
    ['n(Ca(OH)₂)', 'Ca(OH)₂', '\\ce{Ca(OH)2}'],
    ['n(ester)', 'ester', '\\text{ester}'],
  ])('%s', (label, text, tex) => expect(speciesIn(label)).toEqual({ text, tex }));

  it.each(['Kc', 'p(total)', 'V', 'ΔfH(CO)', '[PCl₃] × [Cl₂]', 'c'])('%s names none', (label) => expect(speciesIn(label)).toBeUndefined());

  it('every species found in a question renders', () => {
    for (const t of [...ALL_TEMPLATES, ...CASE_PARTS, ...PAPER_TASKS])
      for (const s of [...t.given.map((g) => speciesIn(g.label)), ...t.wordings.flatMap(reactionIn)])
        if (s) expect(() => katex.renderToString(`[${s.tex}]`, { throwOnError: true }), `${t.id} ${s.tex}`).not.toThrow();
  });
});

describe('the reaction in a question', () => {
  it('gives its species and coefficients', () => {
    expect(reactionIn('In the Contact process, $\\ce{2SO2 + O2 <=> 2SO3}$ with').map((s) => [s.text, s.nu])).toEqual([
      ['SO₂', -2],
      ['O₂', -1],
      ['SO₃', 2],
    ]);
  });
  it('leaves out solids', () => {
    expect(reactionIn('$\\ce{AgCl(s) <=> Ag+ + Cl-}$').map((s) => s.text)).toEqual(['Ag⁺', 'Cl⁻']);
  });
  it('is not guessed at when there is none, or more than one step', () => {
    expect(reactionIn('$\\ce{H2 -> 2H}$')).toEqual([]);
    expect(reactionIn('$\\ce{A <=> I -> P}$')).toEqual([]);
  });
});

describe('naming the places in K', () => {
  const reaction = reactionIn('$\\ce{2SO2 + O2 <=> 2SO3}$');
  const of = (text: string, nu: number): Place => ({ nu, species: speciesName(text), state: 'filled' });
  const names = (places: Place[], extra = {}) => nameSpecies(places, { reaction, ...extra }).map((n) => n?.text);

  it('fills in as things are connected', () => {
    expect(names([of('SO₂', -1), { nu: 1, state: 'empty' }])).toEqual(['SO₂', BLANK.text]);
  });
  it('names the unknown from the answer the question asks for', () => {
    expect(names([of('SO₂', -1), { nu: 1, state: 'bare' }], { answer: speciesName('SO₃'), unknown: 1 })).toEqual(['SO₂', 'SO₃']);
  });
  it('names "0 at the start" from the reaction', () => {
    expect(names([of('SO₂', -2), of('O₂', -1), { nu: 1, state: 'bare' }])).toEqual(['SO₂', 'O₂', 'SO₃']);
    expect(names([{ nu: -5, state: 'bare' }])).toEqual([undefined]);
  });
  it('does not guess at a value it cannot trace', () => {
    expect(names([{ nu: 2, state: 'filled' }])).toEqual([undefined]);
  });
});
