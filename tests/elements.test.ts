import { describe, expect, it } from 'vitest';
import { ALL_TEMPLATES, CASE_PARTS } from '@/data/templates';
import { atomicMass, ELEMENTS, massTableOf, massText, molarMass, place, prettyFormula, spellMass } from '@/engine/elements';
import { buildPlacement } from '@/features/level/placement';
import { evaluateBlocks } from '@/features/calc/flow/model';
import { instantiate, massesUsed } from '@/engine/template';

describe('the periodic table', () => {
  it('has all 118 elements, each in its own place', () => {
    expect(ELEMENTS).toHaveLength(118);
    expect(new Set(ELEMENTS.map((e) => e.symbol)).size).toBe(118);
    expect(new Set(ELEMENTS.map((e) => JSON.stringify(place(e.z)))).size).toBe(118);
    const at = (s: string) => place(ELEMENTS.find((e) => e.symbol === s)!.z);
    expect(at('H')).toEqual({ row: 1, col: 1 });
    expect(at('He')).toEqual({ row: 1, col: 18 });
    expect(at('Al')).toEqual({ row: 3, col: 13 });
    expect(at('Cu')).toEqual({ row: 4, col: 11 });
    expect(at('Hf')).toEqual({ row: 6, col: 4 });
    expect(at('Og')).toEqual({ row: 7, col: 18 });
    expect(at('La')).toEqual({ row: 9, col: 3 });
    expect(at('Lr')).toEqual({ row: 10, col: 17 });
  });

  it('is as precise as the level’s own table', () => {
    const three = (s: string) => (['gcse', 'school', 'olympiad'] as const).map((t) => massText(s, t));
    expect(three('H')).toEqual(['1', '1.0', '1.008']);
    expect(three('Cl')).toEqual(['35.5', '35.5', '35.45']);
    expect(three('Cu')).toEqual(['63.5', '63.5', '63.55']);
    expect(three('Mg')).toEqual(['24', '24.3', '24.31']);
    expect(three('Tc')).toEqual(['98', '98', '98']);
    expect([massTableOf(['gcse']), massTableOf(['alevel']), massTableOf(['c3l6', 'icho']), massTableOf(['ukcho2', 'icho'])]).toEqual([
      'gcse',
      'school',
      'school',
      'olympiad',
    ]);
  });

  it('adds up a formula, brackets and all, and shows the sum', () => {
    expect(molarMass('CaCO3', 'gcse')).toBe(100);
    expect(molarMass('Mg(NO3)2', 'gcse')).toBe(148);
    expect(molarMass('Fe2(SO4)3', 'gcse')).toBe(400);
    expect(molarMass('CuSO4', 'school')).toBeCloseTo(159.6, 9);
    expect(prettyFormula('Fe2(SO4)3')).toBe('Fe₂(SO₄)₃');
    expect(spellMass('CaCO3', 'gcse')).toBe('40 + 12 + 3 × 16');
    expect(() => molarMass('Xx2', 'gcse')).toThrow();
    expect(atomicMass('Fe', 'olympiad')).toBeCloseTo(55.85, 9);
  });
});

describe('questions and the periodic table', () => {
  /** The mass is the clue to an unknown, so no table can give it. */
  const CLUES = new Set(['calc-gc-ar-from-mr', 'calc-gc-molecular-formula', 'case-hydrogencarbonate-c']);
  for (const t of [...ALL_TEMPLATES, ...CASE_PARTS])
    it(`${t.id} gives no Ar or Mr that can be looked up`, () => {
      const r = instantiate(t, 5);
      if (!r.ok) throw new Error(r.error.message);
      const masses = r.value.givens.filter((g) => ['g/mol', 'rel'].includes(g.q.unit));
      expect(masses.length, masses.map((g) => g.label).join()).toBe(CLUES.has(t.id) ? 1 : 0);
      // Every mass the route uses comes from the table.
      for (const m of r.value.masses) expect(m.q.value * 1000).toBeCloseTo(molarMass(m.formula, massTableOf(t.levels)), 6);
    });
});

it('the worked route shows how each mass it needs adds up', () => {
  const t = ALL_TEMPLATES.find((x) => x.id === 'calc-gc-moles-from-mass')!;
  const r = instantiate(t, 5);
  if (!r.ok) throw new Error(r.error.message);
  expect(massesUsed(t, r.value)).toEqual(['Mr(CaCO₃) = 40 + 12 + 3 × 16 = 100']);
});

it('the placement quiz, which has no periodic table, asks nothing that needs one', () => {
  for (let seed = 0; seed < 30; seed++) for (const q of buildPlacement(seed)) expect(q.inst.masses).toEqual([]);
});

it('an element block gives its relative atomic mass, and a weighted sum of them a formula mass', () => {
  const el = (symbol: string) => ({ id: symbol, data: { kind: 'element' as const, symbol, table: 'gcse' as const } });
  const v = evaluateBlocks(
    [el('Ca'), el('C'), el('O'), { id: 'M', data: { kind: 'arith', op: 'sum', param: 1, coefs: ['1', '1', '3'] } }],
    ['Ca', 'C', 'O'].map((source, i) => ({ source, target: 'M', targetHandle: `t${i + 1}` })),
    [],
    true,
  );
  expect(v.Ca!.label).toBe('Ca');
  expect(v.M!.value).toMatchObject({ value: 0.1, unit: 'rel' });
});
