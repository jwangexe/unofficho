// @vitest-environment jsdom
/** The question screen: Exam's switch, clock and tables, whole-number answers, marked canvases, and Learn in either view. */
import { act, createElement as h, type ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calcTemplateById } from '@/data/templates';
import { GCSE_LESSONS } from '@/data/learn/gcse';
import { ANY_COURSE } from '@/data/levels/courses';
import { checkAnswer } from '@/engine/check';
import { formulaById } from '@/engine/formulas';
import { formatQuantity, qty } from '@/engine/quantity';
import type { CalcTable } from '@/engine/table';
import { instantiate, type CalcInstance } from '@/engine/template';
import { answerText } from '@/features/calc/answerText';
import { useExam } from '@/features/calc/exam';
import { LearnFeed } from '@/features/calc/learn/LearnFeed';
import { lessonsFor, lessonTemplate, workedQuestion } from '@/features/calc/learn/lessons';
import { coachSteps } from '@/features/calc/learn/steps';
import { usePaperMarks } from '@/features/calc/paperMarks';
import { QuestionCard } from '@/features/calc/QuestionCard';
import { useMechStyle } from '@/features/mechanisms/style';
import { CALC_CHOICE_KEYS, resetCalcChoices } from '@/features/calc/resetChoices';
import { ResultPanel } from '@/features/calc/ResultPanel';
import { useCalcStore, type Chip, type FlowState } from '@/features/calc/store';
import { TablePanel } from '@/features/calc/TablePanel';
import { useCalcView, useLearnView } from '@/features/calc/view';
import { clear, click, draw, find } from './dom';

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
globalThis.DOMMatrixReadOnly ??= class {
  m22 = 1;
} as unknown as typeof DOMMatrixReadOnly;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.scrollTo ??= () => {};

const make = (id: string, seed = 1): CalcInstance => {
  const r = instantiate(calcTemplateById.get(id)!, seed);
  if (!r.ok) throw new Error('no question');
  return { ...r.value, key: `${r.value.key}~${Math.random()}` };
};
const card = (inst: CalcInstance, props: Partial<ComponentProps<typeof QuestionCard>> = {}) =>
  h(
    MemoryRouter,
    null,
    h(QuestionCard, {
      inst,
      template: calcTemplateById.get(inst.templateId)!,
      demo: true,
      onNext: () => {},
      onSheetChange: () => {},
      ...props,
    }),
  );
const chip = (id: string, label: string, value: number, unit: string): Chip => ({
  id,
  label,
  q: qty(value, unit),
  sig: 3,
  source: 'given',
});
const alert = () => document.querySelector('[role="alert"]')?.textContent;

beforeEach(() => {
  localStorage.clear();
  resetCalcChoices();
});
afterEach(() => {
  clear();
  vi.useRealTimers();
});

describe('the Exam switch', () => {
  it('carries on from the old Exam tab once, then stays off when turned off', async () => {
    localStorage.setItem('unofficho.calcMode', 'exam');
    const start = async () => {
      vi.resetModules();
      return (await import('@/features/calc/exam')).useExam;
    };
    const first = await start();
    expect(first.getState().on).toBe(true);
    first.getState().set(false);
    expect((await start()).getState().on).toBe(false);
  });
});

describe('what the device remembers', () => {
  it('goes, on the device and on screen, for the next student', () => {
    useExam.getState().set(true);
    useCalcView.getState().setView('chips');
    useLearnView.getState().setView('chips');
    useMechStyle.getState().setStyle('pick');
    localStorage.setItem('unofficho.calcMode', 'mechanisms');
    expect(CALC_CHOICE_KEYS.filter((k) => localStorage.getItem(k) === null)).toEqual([]);
    resetCalcChoices();
    expect(CALC_CHOICE_KEYS.filter((k) => localStorage.getItem(k) !== null)).toEqual([]);
    expect([useExam.getState().on, useCalcView.getState().view, useLearnView.getState().view]).toEqual([false, 'blocks', 'blocks']);
    expect(useMechStyle.getState().style).toBe('derive');
  });
});

describe('the exam clock', () => {
  it('runs on while the card is out of the feed, and keeps the time of the answer', () => {
    vi.useFakeTimers();
    useCalcView.setState({ view: 'chips' });
    const inst = make('calc-second-order-half-life');
    useCalcStore.getState().ensure(inst);
    const time = () => find('[role="timer"]').textContent;
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    draw(card(inst, { exam: true }));
    wait(30_000);
    expect(time()).toBe('⏱ 0:30');
    clear();
    wait(60_000);
    draw(card(inst, { exam: true }));
    wait(1000);
    expect(time()).toBe('⏱ 1:31');

    click(find('button', [...document.querySelectorAll('[aria-label="Givens and results"] button')][0]!.textContent!));
    click([...document.querySelectorAll('button')].find((b) => b.textContent!.startsWith('Submit'))!);
    expect(time()).toBe('⏱ 1:31');
    clear();
    wait(60_000);
    draw(card(inst, { exam: true }));
    expect(time()).toBe('⏱ 1:31');
  });
});

describe('the table in Exam mode', () => {
  const g = [chip('g.a', 'm(A)', 2, 'g'), chip('g.b', 'm(B)', 3, 'g')];
  const row = (chips: Chip[]) => ({
    columns: ['A', 'B'],
    rows: [{ id: 'r1', label: 'm', cells: chips.map((c) => ({ q: c.q, deps: [c.id] })) }],
  });
  const table = (chips: Chip[], strictUnits: boolean, started?: CalcTable) => {
    const onChange = vi.fn();
    const formulas = [formulaById.get('moles-mass')!];
    draw(h(MemoryRouter, null, h(TablePanel, { table: started, onChange, chips, formulas, strictUnits, onCompute: () => {} })));
    return onChange;
  };
  const button = (text: string) => click([...document.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!);

  it.each([true, false])('refuses a formula’s input in the wrong unit only in Exam (%s)', (strict) => {
    const kg = [chip('g.a', 'm(A)', 2, 'kg'), chip('g.b', 'm(B)', 3, 'kg'), chip('g.M', 'M', 40, 'g/mol')];
    const change = table(kg, strict, row(kg.slice(0, 2)));
    button('Formula');
    button('Moles from mass');
    button('Add row');
    if (strict) {
      expect(alert()).toBe('m must be in g. Convert it first.');
      expect(change).not.toHaveBeenCalled();
    } else expect(change).toHaveBeenCalledOnce();
  });

  it.each([true, false])('refuses to add rows in different units only in Exam (%s)', (strict) => {
    const kg = [chip('g.c', 'm(A)', 1, 'kg'), chip('g.d', 'm(B)', 1, 'kg')];
    const started = row(g);
    started.rows.push({ ...row(kg).rows[0]!, id: 'r2', label: 'extra' });
    const change = table([...g, ...kg], strict, started);
    button('+ − × ÷');
    click(find('[role="radio"]', '−'));
    button('Row m');
    button('Add row');
    if (strict) {
      expect(alert()).toBe('Exam mode: convert these to the same units first.');
      expect(change).not.toHaveBeenCalled();
    } else expect(change).toHaveBeenCalledOnce();
  });

  it('does not offer a ready-made row of mixed units', () => {
    const mixed = [g[0]!, chip('g.b', 'm(B)', 3, 'kg')];
    table(mixed, false);
    expect(document.body.textContent).toContain('m: A, B');
    table(mixed, true);
    expect(document.body.textContent).not.toContain('m: A, B');
    table(g, true);
    expect(document.body.textContent).toContain('m: A, B');
  });
});

describe('whole-number answers on a card', () => {
  it.each([
    'calc-gc-balance-combustion',
    'calc-gc-water-of-crystallisation',
    'calc-al-water-of-crystallisation',
    'calc-al-empirical-formula',
  ])('%s', (id) => {
    const t = calcTemplateById.get(id)!;
    let near = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const r = instantiate(t, seed);
      if (!r.ok) continue;
      const inst = r.value;
      expect(answerText(inst)).toMatch(/^\d+$/);
      expect(Math.abs(inst.expected.value / Number(answerText(inst)) - 1)).toBeLessThan(0.02);
      if (formatQuantity(inst.expected, 3).includes('.0') || near) continue;
      near++;
      draw(h(ResultPanel, { result: checkAnswer(t, inst, qty(1, '1'), []), template: t, inst }));
      expect(find('dd').textContent).toBe(`${t.answer.label} = ${answerText(inst)}`);
      expect(document.querySelector('ol')!.textContent).toContain(`${formatQuantity(inst.expected, 4)} ≈ ${answerText(inst)}`);
    }
  });
});

describe('a canvas already marked', () => {
  it('keeps the working the result is about until Try again', () => {
    const inst = make('calc-second-order-half-life');
    const t = calcTemplateById.get(inst.templateId)!;
    const { ensure, setFlow, setResult } = useCalcStore.getState();
    ensure(inst);
    const flow: FlowState = {
      nodes: [
        { id: 'p', position: { x: 0, y: 0 }, data: { kind: 'arith', op: 'pow', param: 2 } },
        { id: 'answer', position: { x: 400, y: 0 }, data: { kind: 'answer' } },
      ],
      edges: [],
    };
    setFlow(inst.key, flow);
    setResult(inst.key, checkAnswer(t, inst, qty(1, 's'), []), true);
    draw(card(inst));
    const power = () => find<HTMLInputElement>('[aria-label="Power / root"] input');
    const dots = () => [...document.querySelectorAll('.flow-handle')].map((e) => e.classList.contains('connectable'));
    expect(power().disabled).toBe(true);
    expect(dots()).not.toContain(true);
    click(find('button', 'Try again'));
    expect(power().disabled).toBe(false);
    expect(dots()).not.toContain(false);
    expect(useCalcStore.getState().cards[inst.key]!.flow!.nodes.map((n) => n.id)).toEqual(['p', 'answer']);
  });
});

describe('Learn', () => {
  const lessons = lessonsFor(ANY_COURSE);
  const learn = () => draw(h(MemoryRouter, null, h(LearnFeed, { lessons, course: ANY_COURSE, full: false })));
  const guide = () => find('[aria-label="Rad’s guide"]').textContent!;
  const button = (text: string, within: ParentNode = document) =>
    click([...within.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!);
  const first = () => document.querySelector('section[aria-label="Question 1"]')!;
  const active = () => Object.keys(useCalcStore.getState().cards).filter((k) => k.includes('~learn'));

  it('starts in Blocks whatever Calculations uses, and can be finished in Chips with buttons alone', () => {
    useCalcView.getState().setView('chips');
    localStorage.setItem('unofficho.lesson', 'learn-isotopes');
    const mark = vi.spyOn(usePaperMarks.getState(), 'mark').mockImplementation(() => {});
    learn();
    expect(first().querySelector('[data-flow-pane]')).not.toBeNull();
    button('Blocks', first());
    expect(first().querySelector('[data-flow-pane]')).toBeNull();
    // Calculations keeps its own choice.
    useLearnView.getState().setView('chips');
    expect(useCalcView.getState().view).toBe('chips');

    button('Start', first());
    const operate = (name: string, inputs: string[]) => {
      button('+ Operation', first());
      button(name, document.querySelector('[role="dialog"]')!);
      for (const label of inputs)
        click(
          [...first().querySelectorAll<HTMLElement>('[aria-label="Givens and results"] button')].find((b) =>
            b.textContent!.startsWith(label),
          )!,
        );
      button('Compute', first());
    };
    const chips = () => [...first().querySelectorAll('[aria-label="Givens and results"] button')].map((b) => b.textContent!);
    const label = (i: number) => chips()[i]!.split(' = ')[0]!;
    expect(guide()).toContain('Step 1 of 3');
    expect(guide()).toContain('Tap + Operation and choose “Multiply” under Maths.');
    operate('Multiply', [label(0), label(1)]);
    expect(guide()).toContain('Step 2 of 3');
    operate('Multiply', [label(2), label(3)]);
    expect(guide()).toContain('Step 3 of 3');
    const at = chips().length;
    operate('Add', [label(at - 2), label(at - 1)]);
    expect(guide()).toContain('Tap the chip for');
    click([...first().querySelectorAll<HTMLElement>('[aria-label="Givens and results"] button')].at(-1)!);
    button('Submit', first());
    expect(guide()).toContain('Solved');
    expect(mark).toHaveBeenCalledWith('learn-isotopes', true);
    mark.mockRestore();
  });

  it('keeps a lesson part way through for the return, and not for the next student', () => {
    localStorage.setItem('unofficho.lesson', 'learn-moles-mass');
    learn();
    const [worked] = active().slice(-4);
    const canvas = () => useCalcStore.getState().cards[worked!]!.flow!.nodes.length;
    const before = canvas();
    click(find('section[aria-label="Question 1"] section[aria-label="Blocks"] button', '123Constant'));
    expect(canvas()).toBe(before + 1);
    const nodes = first().querySelectorAll('.react-flow__node').length;
    clear();
    learn();
    expect(first().querySelectorAll('.react-flow__node')).toHaveLength(nodes);
    clear();
    resetCalcChoices();
    learn();
    expect(first().querySelectorAll('.react-flow__node')).toHaveLength(nodes - 1);
  });

  it('gives instructions for Chips that name no block or arrow', () => {
    for (const l of GCSE_LESSONS)
      for (const e of l.examples) {
        const t = lessonTemplate(e);
        for (const s of coachSteps(t, workedQuestion(t), 'chips')) {
          expect(s.how).toContain('Tap + Operation and choose');
          expect(s.how, s.id).not.toMatch(/undefined|\{\d\}|[gn]\.\w|block|[Cc]onnect/);
        }
      }
  });
});
