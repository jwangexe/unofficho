import { describe, expect, it } from 'vitest';
import { qty, type Quantity } from '@/engine/quantity';
import { reactionIn, speciesName } from '@/engine/species';
import { getUnit } from '@/engine/units';
import {
  FLOW_ARITH,
  addSpecies,
  addTerm,
  evaluateBlocks,
  gapsOf,
  hasOutput,
  makesLoop,
  newBlock,
  removeSpecies,
  removeTerm,
  typedPower,
  type Block,
  type FormulaData,
  type Wire,
} from '@/features/calc/flow/model';
import type { Chip } from '@/features/calc/store';

const chip = (id: string, label: string, value: number, unit: string): Chip => ({
  id,
  label,
  q: qty(value, unit),
  sig: 3,
  source: 'given',
});
const chips = [
  chip('g.k1', 'k₁', 0.37, '1/s'),
  chip('g.km1', 'k₋₁', 2100, '1/s'),
  chip('g.k2', 'k₂', 760, '1/s'),
  chip('g.m', 'm', 5.85, 'g'),
  chip('g.M', 'M', 58.44, 'g/mol'),
];
/** A quantity's number in its own unit. */
const toUnit = (q: Quantity) => q.value / getUnit(q.unit).factor;
const given = (id: string, chipId: string): Block => ({ id, data: { kind: 'given', chipId } });
const wire = (source: string, target: string, targetHandle: string): Wire => ({ source, target, targetHandle });

describe('Blocks view: evaluating blocks and wires', () => {
  it('works out the steady-state k_eff from three maths blocks, and the answer takes the last value', () => {
    const blocks: Block[] = [
      given('k1', 'g.k1'),
      given('km1', 'g.km1'),
      given('k2', 'g.k2'),
      { id: 'top', data: newBlock('arith', 'mul') },
      { id: 'bottom', data: newBlock('arith', 'add') },
      { id: 'frac', data: newBlock('arith', 'div') },
      { id: 'answer', data: { kind: 'answer' } },
    ];
    const wires = [
      wire('k1', 'top', 'a'),
      wire('k2', 'top', 'b'),
      wire('km1', 'bottom', 'a'),
      wire('k2', 'bottom', 'b'),
      wire('top', 'frac', 'a'),
      wire('bottom', 'frac', 'b'),
      wire('frac', 'answer', 'in'),
    ];
    const v = evaluateBlocks(blocks, wires, chips);
    expect(v.frac!.value!.value).toBeCloseTo((0.37 * 760) / (2100 + 760), 10);
    expect(v.answer!.value!.value).toBe(v.frac!.value!.value);
  });

  it('solves a formula for the unknown chosen, from whatever is wired into its gaps', () => {
    const blocks: Block[] = [given('m', 'g.m'), given('M', 'g.M'), { id: 'f', data: newBlock('formula', 'moles-mass') }];
    expect(gapsOf(blocks[2]!.data).map((g) => g.id)).toEqual(['m', 'M']);
    const v = evaluateBlocks(blocks, [wire('m', 'f', 'm'), wire('M', 'f', 'M')], chips);
    expect(v.f!.label).toBe('n');
    expect(v.f!.value!.value).toBeCloseTo(5.85 / 58.44, 10);
  });

  it('waits for every gap, and says why a quantity does not fit a gap', () => {
    const blocks: Block[] = [given('m', 'g.m'), given('k1', 'g.k1'), { id: 'f', data: newBlock('formula', 'moles-mass') }];
    const half = evaluateBlocks(blocks, [wire('m', 'f', 'm')], chips);
    expect(half.f!.value).toBeUndefined();
    expect(half.f!.error).toBeUndefined();
    const wrong = evaluateBlocks(blocks, [wire('m', 'f', 'm'), wire('k1', 'f', 'M')], chips);
    expect(wrong.f!.value).toBeUndefined();
    expect(wrong.f!.gapErrors.M).toMatch(/needs/);
  });

  it('converts units for you, except in exam mode', () => {
    const blocks: Block[] = [
      { id: 'p', data: { kind: 'given', chipId: 'g.p' } },
      { id: 'n', data: { kind: 'given', chipId: 'g.n' } },
      { id: 'T', data: { kind: 'given', chipId: 'g.T' } },
      { id: 'gas', data: { ...newBlock('formula', 'ideal-gas'), solveFor: 'V' } as never },
    ];
    const gas = [chip('g.p', 'p', 101325, 'Pa'), chip('g.n', 'n', 1, 'mol'), chip('g.T', 'T', 298.15, 'K')];
    const w = [wire('p', 'gas', 'p'), wire('n', 'gas', 'n'), wire('T', 'gas', 'T')];
    const easy = evaluateBlocks(blocks, w, gas);
    expect(easy.gas!.value!.value).toBeCloseTo(0.02446, 4);
    expect(easy.gas!.gapNotes.p).toMatch(/converted for you/);
    const exam = evaluateBlocks(blocks, w, gas, true);
    expect(exam.gas!.value).toBeUndefined();
    expect(exam.gas!.gapErrors.p).toMatch(/must be in kPa/);
  });

  it('refuses a wire that would make a loop', () => {
    const wires = [wire('a', 'b', 'a'), wire('b', 'c', 'a')];
    expect(makesLoop(wires, 'c', 'a')).toBe(true);
    expect(makesLoop(wires, 'a', 'c')).toBe(false);
    expect(makesLoop(wires, 'a', 'a')).toBe(true);
  });

  it('a constant block has no gaps, one output, and gives the number typed into it', () => {
    const constant = (text: string): Block => ({ id: 'c', data: { kind: 'number', text } });
    expect(gapsOf(constant('2').data)).toEqual([]);
    expect(hasOutput(constant('2').data)).toBe(true);
    const value = (text: string) => evaluateBlocks([constant(text)], [], chips).c!;
    expect(value('2').value).toEqual(qty(2, '1'));
    expect(value('2').label).toBe('2');
    expect(value('−0.5').value!.value).toBe(-0.5);
    expect(value('1.5e-3').value!.value).toBe(0.0015);
    // Nothing typed yet is waiting, not wrong.
    expect(value(' ').value).toBeUndefined();
    expect(value(' ').error).toBeUndefined();
    for (const bad of ['abc', '1e999', '0x10']) {
      expect(value(bad).value).toBeUndefined();
      expect(value(bad).error).toBe('Type a number');
    }
  });

  it('multiplying by a constant keeps the unit, and replaces the "multiply by a coefficient" block', () => {
    const blocks: Block[] = [
      given('m', 'g.m'),
      { id: 'c', data: { kind: 'number', text: '3' } },
      { id: 'x', data: newBlock('arith', 'mul') },
    ];
    const v = evaluateBlocks(blocks, [wire('c', 'x', 'a'), wire('m', 'x', 'b')], chips, true).x!;
    expect(v.value).toMatchObject({ unit: 'g' });
    expect(v.value!.value).toBeCloseTo(3 * qty(5.85, 'g').value, 12);
    expect(FLOW_ARITH.map((d) => d.op)).not.toContain('scale');
  });
});

describe('Blocks view: weighted sum', () => {
  const bonds = [
    chip('g.a', 'H–Cl', 432, 'kJ/mol'),
    chip('g.b', 'H–H', 436, 'kJ/mol'),
    chip('g.c', 'Cl–Cl', 243, 'kJ/mol'),
    chip('g.j', 'other', 243000, 'J/mol'),
    chip('g.m', 'm', 5, 'g'),
  ];
  const givens = [given('a', 'g.a'), given('b', 'g.b'), given('c', 'g.c'), given('j', 'g.j'), given('m', 'g.m')];
  type Sum = Parameters<typeof addTerm>[0];
  const sum = (...coefs: string[]) => ({ ...newBlock('arith', 'sum'), coefs }) as Sum;
  const run = (data: Sum, into: string[], strict = false, extra: Block[] = []) =>
    evaluateBlocks(
      [...givens, ...extra, { id: 's', data }],
      into.map((x, i) => wire(x, 's', `t${i + 1}`)),
      bonds,
      strict,
    ).s!;

  it('is offered, and starts with two terms of +1', () => {
    expect(FLOW_ARITH.map((d) => d.op)).toContain('sum');
    expect(gapsOf(newBlock('arith', 'sum')).map((g) => g.id)).toEqual(['t1', 't2']);
    expect(toUnit(run(newBlock('arith', 'sum') as Sum, ['a', 'b']).value!)).toBeCloseTo(868, 9);
  });

  it('adds and takes away each term as many times as its number says', () => {
    expect(toUnit(run(sum('2', '−1', '-1'), ['a', 'b', 'c']).value!)).toBeCloseTo(2 * 432 - 436 - 243, 9);
    expect(toUnit(run(sum('0.75', '.25'), ['a', 'b']).value!)).toBeCloseTo(433, 9);
  });

  it('waits for every gap, and for a number on every term', () => {
    expect(run(sum('2', '1'), ['a']).value).toBeUndefined();
    expect(run(sum('2', '1'), ['a']).error).toBeUndefined();
    for (const bad of ['', '−', 'x']) expect(run(sum('2', bad), ['a', 'b']).error).toBe('Type a number for each term');
  });

  it('needs like units: converted for you, except in exam mode; a plain 0 fits anywhere', () => {
    expect(run(sum('1', '1'), ['a', 'm']).error).toMatch(/same units/);
    expect(toUnit(run(sum('1', '1'), ['a', 'j']).value!)).toBeCloseTo(675, 9);
    expect(run(sum('1', '1'), ['a', 'j'], true).error).toMatch(/^Exam mode/);
    const zero: Block = { id: 'z', data: { kind: 'number', text: '0' } };
    expect(toUnit(run(sum('1', '1'), ['z', 'a'], true, [zero]).value!)).toBeCloseTo(432, 9);
  });

  it('terms can be added and removed; later ones, and their arrows, move down one', () => {
    expect(addTerm(sum('2', '−1')).coefs).toEqual(['2', '−1', '1']);
    const { data, gap } = removeTerm(sum('2', '−1', '3'), 2);
    expect(data.coefs).toEqual(['2', '3']);
    expect(['t1', 't2', 't3'].map(gap)).toEqual(['t1', null, 't2']);
  });
});

describe('Blocks view: formulas over any number of species (Kc, Kp, ICE)', () => {
  const eq = [
    chip('g.N', '[N₂]', 0.5, 'mol/dm3'),
    chip('g.H', '[H₂]', 1.2, 'mol/dm3'),
    chip('g.A', '[NH₃]', 0.3, 'mol/dm3'),
    chip('g.K', 'K', 50, '1'),
  ];
  const N = given('N', 'g.N');
  const H = given('H', 'g.H');
  const A = given('A', 'g.A');
  const kc = (solveFor: string, steps: Record<string, number>): FormulaData => ({ kind: 'formula', formula: 'kc', solveFor, steps });

  it('starts with a reactant and a product, and a gap for each', () => {
    const d = newBlock('formula', 'kc') as FormulaData;
    expect(d.steps).toEqual({ nu1: -1, nu2: 1 });
    expect(gapsOf(d).map((g) => g.id)).toEqual(['X1', 'X2']);
    expect(gapsOf(addSpecies(d)).map((g) => g.id)).toEqual(['X1', 'X2', 'X3']);
  });

  it('works out Kc = [NH₃]²/([N₂][H₂]³), with its units', () => {
    const f: Block = { id: 'f', data: kc('K', { nu1: -1, nu2: -3, nu3: 2 }) };
    const v = evaluateBlocks([N, H, A, f], [wire('N', 'f', 'X1'), wire('H', 'f', 'X2'), wire('A', 'f', 'X3')], eq);
    expect(v.f!.label).toBe('Kc');
    expect(v.f!.value!.unit).toBe('dm6/mol2');
    expect(toUnit(v.f!.value!)).toBeCloseTo(0.3 ** 2 / (0.5 * 1.2 ** 3), 8);
  });

  it('a power takes a decimal comma, and says so when it is not a number', () => {
    const root = (text: string) => {
      const pow: Block = { id: 'p', data: { ...newBlock('arith', 'pow'), ...typedPower(text) } as Block['data'] };
      return evaluateBlocks([{ id: 'n', data: { kind: 'number', text: '9' } }, pow], [wire('n', 'p', 'a')], []).p!;
    };
    expect(root('0,5').value!.value).toBeCloseTo(3, 9);
    expect(root('−1').value!.value).toBeCloseTo(1 / 9, 9);
    for (const text of ['1/2', '', '1,000']) {
      expect(root(text).value).toBeUndefined();
      expect(root(text).error).toBe('Type the exponent as a number, such as 0.5');
    }
  });

  it('removing a species moves the later ones, and their arrows, down one', () => {
    const three = kc('K', { nu1: -1, nu2: -3, nu3: 2 });
    const { data, gap } = removeSpecies(three, 2);
    expect(data).toEqual(kc('K', { nu1: -1, nu2: 2 }));
    expect(['X1', 'X2', 'X3', 'K'].map(gap)).toEqual(['X1', null, 'X2', 'K']);
    expect(removeSpecies({ ...three, solveFor: 'X3' }, 2).data.solveFor).toBe('X2');
    // The unknown itself removed: back to K.
    expect(removeSpecies({ ...three, solveFor: 'X2' }, 2).data.solveFor).toBe('K');
  });

  it('is written with the question’s own species as they are connected', () => {
    const reaction = reactionIn('$\\ce{N2 + 3H2 <=> 2NH3}$');
    const f = (solveFor: string): Block => ({ id: 'f', data: kc(solveFor, { nu1: -1, nu2: -3, nu3: 2 }) });
    const names = (blocks: Block[], wires: Wire[], solveFor = 'K') =>
      evaluateBlocks([...blocks, f(solveFor)], wires, eq, false, { reaction, answer: speciesName('NH₃') }).f!.names!.map((n) => n?.text);
    expect(names([], [])).toEqual(['?', '?', '?']);
    expect(names([H], [wire('H', 'f', 'X2')])).toEqual(['?', 'H₂', '?']);
    // Through the blocks between: half of N₂ is still N₂. The unknown is what the question asks for.
    const half: Block = { id: 'half', data: newBlock('arith', 'div') };
    const wires = [wire('N', 'half', 'a'), wire('half', 'f', 'X1'), wire('H', 'f', 'X2')];
    expect(names([N, H, half], wires, 'X3')).toEqual(['N₂', 'H₂', 'NH₃']);
    // A total is of no one species.
    const total: Block = { id: 'half', data: newBlock('arith', 'add') };
    expect(names([N, H, total], [...wires, wire('H', 'half', 'b')], 'X3')).toEqual([undefined, 'H₂', 'NH₃']);
  });

  it('a constant 0 fits any gap, whatever its units', () => {
    const zero: Block = { id: 'z', data: { kind: 'number', text: '0' } };
    // At equilibrium already: ξ = 0, so K is the ratio as it stands.
    const ice: Block = { id: 'f', data: { kind: 'formula', formula: 'ice', solveFor: 'K', steps: { nu1: -1, nu2: 1 } } };
    const k = evaluateBlocks([zero, N, H, ice], [wire('z', 'f', 'xi'), wire('N', 'f', 'X01'), wire('H', 'f', 'X02')], eq, true).f!;
    expect(k.gapErrors).toEqual({});
    expect(k.value!.value).toBeCloseTo(1.2 / 0.5, 9);
    // In add and subtract, either way round, it takes the other's unit.
    for (const [a, b, want] of [
      ['z', 'N', -0.5],
      ['N', 'z', 0.5],
    ] as const) {
      const sub: Block = { id: 'f', data: newBlock('arith', 'sub') };
      const v = evaluateBlocks([zero, N, sub], [wire(a, 'f', 'a'), wire(b, 'f', 'b')], eq, true).f!;
      expect(v.value!.unit).toBe('mol/dm3');
      expect(toUnit(v.value!)).toBeCloseTo(want, 9);
    }
    // Where 0 makes no sense, the message is about the value, not its units.
    const c: Block = { id: 'f', data: kc('K', { nu1: -1, nu2: 1 }) };
    expect(evaluateBlocks([zero, c], [wire('z', 'f', 'X1')], eq).f!.gapErrors.X1).toMatch(/must be positive/);
  });

  it('the pressure ICE block is written with the gases connected to it', () => {
    const p = [chip('p1', 'p(PCl₅)', 100, 'kPa')];
    const blocks: Block[] = [
      { id: 'g', data: { kind: 'given', chipId: 'p1' } },
      { id: 'xi', data: { kind: 'number', text: '0' } },
      { id: 'f', data: { kind: 'formula', formula: 'ice-p', solveFor: 'K', steps: { nu1: -1, nu2: 1 } } },
    ];
    const reaction = reactionIn('$\\ce{PCl5 <=> PCl3 + Cl2}$');
    const v = evaluateBlocks(blocks, [wire('g', 'f', 'X01'), wire('xi', 'f', 'xi')], p, false, { reaction }).f!;
    expect(v.gapErrors).toEqual({});
    expect(v.names![0]!.text).toBe('PCl₅');
  });

  it('takes a constant 0 as "none at the start" in ICE, but no other plain number', () => {
    const ice: Block = { id: 'f', data: { kind: 'formula', formula: 'ice', solveFor: 'xi', steps: { nu1: -1, nu2: -1, nu3: 2 } } };
    const run = (text: string) =>
      evaluateBlocks(
        [given('K', 'g.K'), N, H, { id: 'z', data: { kind: 'number', text } }, ice],
        [wire('K', 'f', 'K'), wire('N', 'f', 'X01'), wire('H', 'f', 'X02'), wire('z', 'f', 'X03')],
        eq,
        true,
      ).f!;
    const xi = toUnit(run('0').value!);
    expect((2 * xi) ** 2 / ((0.5 - xi) * (1.2 - xi))).toBeCloseTo(50, 4);
    expect(run('1').gapErrors.X03).toMatch(/needs/);
  });
});
