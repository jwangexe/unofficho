// @vitest-environment jsdom
/** The Chips view's panels: typed powers and coefficients, and "Solve for" as species are taken off. */
import { createElement as h } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calcTemplateById } from '@/data/templates';
import { formulaById } from '@/engine/formulas';
import { qty } from '@/engine/quantity';
import { instantiate } from '@/engine/template';
import { ARITH, ArithPanel } from '@/features/calc/ArithPanel';
import { FormulaPanel, type ComputeOutput } from '@/features/calc/FormulaPanel';
import { QuestionCard } from '@/features/calc/QuestionCard';
import { useCalcStore, type Chip } from '@/features/calc/store';
import { useCalcView } from '@/features/calc/view';
import { clear, click, draw, find, type } from './dom';

const chip = (id: string, label: string, value: number, unit: string): Chip => ({
  id,
  label,
  q: qty(value, unit),
  sig: 3,
  source: 'given',
});
const alert = () => document.querySelector('[role="alert"]')?.textContent;

afterEach(clear);
// The canvas watches its size; jsdom has none.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe('ArithPanel: numbers typed in', () => {
  const panel = (op: string) => {
    const onCompute = vi.fn<(out: ComputeOutput) => void>();
    const x = chip('g.x', 'x', 9, '1');
    draw(h(ArithPanel, { def: ARITH.find((d) => d.op === op)!, chips: [x], initial: x, onCompute }));
    const compute = (text: string) => {
      type(find<HTMLInputElement>('input'), text);
      click(find('button', 'Compute'));
      return onCompute.mock.lastCall?.[0].chip.q.value;
    };
    return { compute, onCompute };
  };

  it('takes a decimal comma in a power', () => {
    expect(panel('pow').compute('0,5')).toBeCloseTo(3, 9);
  });

  it.each(['1/2', '', 'x', '1,000'])('says that the power “%s” is not a number, rather than use 1', (text) => {
    const { compute, onCompute } = panel('pow');
    compute(text);
    expect(onCompute).not.toHaveBeenCalled();
    expect(alert()).toBe('Type the exponent as a number, such as 0.5');
    // The message goes as soon as it is put right.
    type(find<HTMLInputElement>('input'), '0.5');
    expect(alert()).toBeUndefined();
  });

  it('does the same for a coefficient, alone or in a sum', () => {
    for (const op of ['scale', 'sum']) {
      const { compute, onCompute } = panel(op);
      compute('1/2');
      expect(onCompute).not.toHaveBeenCalled();
      expect(alert()).toMatch(/^Type a number/);
      expect(compute('−0,5')).toBeCloseTo(-4.5, 9);
      clear();
    }
  });
});

describe('FormulaPanel: removing a species of Kc', () => {
  const eq = [chip('g.a', 'c1', 0.2, 'mol/dm3'), chip('g.b', 'c2', 0.5, 'mol/dm3'), chip('g.k', 'c3', 4, '1')];
  const kc = [...formulaById.values()].find((f) => f.id === 'kc')!;
  const chosen = () => document.querySelector('[aria-label="Solve for"] [aria-checked="true"]');
  const options = () => [...document.querySelectorAll('[aria-label="Solve for"] [role="radio"]')];
  beforeEach(() => {
    draw(h(MemoryRouter, null, h(FormulaPanel, { formula: kc, chips: eq, species: { reaction: [] }, onCompute: () => {} })));
    click(find('button', '+ Add species'));
    // K, X₁, X₂, X₃.
    expect(options()).toHaveLength(4);
  });

  it('follows the unknown when an earlier species goes', () => {
    click(options()[3] as HTMLElement);
    click(find('button', 'Remove X₁'));
    expect(options()).toHaveLength(3);
    expect(chosen()).toBe(options()[2]);
  });

  it('asks again when the unknown itself goes', () => {
    click(options()[3] as HTMLElement);
    click(find('button', 'Remove X₃'));
    expect(chosen()).toBeNull();
    expect(find('button', 'Choose what to solve for')).toHaveProperty('disabled', true);
  });

  it('leaves K as the unknown', () => {
    click(options()[0] as HTMLElement);
    click(find('button', 'Remove X₂'));
    expect(chosen()).toBe(options()[0]);
  });
});

describe('QuestionCard: leaving with an operation open', () => {
  const open = () => {
    useCalcView.setState({ view: 'chips' });
    const template = calcTemplateById.get('calc-second-order-half-life')!;
    const made = instantiate(template, 1);
    if (!made.ok) throw new Error('no question');
    useCalcStore.getState().ensure(made.value);
    const onSheetChange = vi.fn();
    const onNext = vi.fn();
    draw(h(MemoryRouter, null, h(QuestionCard, { inst: made.value, template, demo: true, onNext, onSheetChange })));
    click(find('button', '+ Operation'));
    click(find('[role="tab"]', 'Maths'));
    click([...document.querySelectorAll('button')].find((b) => b.textContent!.includes('Divide'))!);
    expect(document.querySelector('section[aria-label="Divide"]')).not.toBeNull();
    expect(onSheetChange).toHaveBeenLastCalledWith(true);
    return { onSheetChange, onNext };
  };

  it('↓ closes the operation, so the feed can be swiped again', () => {
    const { onSheetChange, onNext } = open();
    click(find('button', 'Skip to next question'));
    expect(onNext).toHaveBeenCalledOnce();
    expect(onSheetChange).toHaveBeenLastCalledWith(false);
  });

  it('so does changing to Blocks, which does not show it', () => {
    const { onSheetChange } = open();
    click(find('button', 'Blocks'));
    expect(onSheetChange).toHaveBeenLastCalledWith(false);
  });
});
