import { describe, expect, it } from 'vitest';
import { GCSE_LESSONS, GCSE_SECTIONS } from '@/data/learn/gcse';
import { ANY_COURSE, BOARD_IDS, courseChoices, GCSE_SKILLS, onCourse } from '@/data/levels/courses';
import { checkAnswer } from '@/engine/check';
import { atomsIn } from '@/engine/elements';
import { isFormulaNode, type GraphNode } from '@/engine/graph';
import type { CalcInstance, CalcTemplate } from '@/engine/template';
import { canvasValues, coachSteps, slipOn, stepsDone } from '@/features/calc/learn/steps';
import { nextStop } from '@/features/calc/learn/place';
import { exampleFor, lessonsFor, lessonTemplate, ownQuestion, workedQuestion } from '@/features/calc/learn/lessons';
import { newBlock, type BlockData } from '@/features/calc/flow/model';
import type { Chip, FlowState } from '@/features/calc/store';

const chipsOf = (inst: CalcInstance): Chip[] =>
  inst.givens.map((g) => ({ id: `g.${g.key}`, label: g.label, q: g.q, sig: g.sig, source: 'given' }));

/** A canvas a student could build: the blocks the coach asks for, added one step at a time. */
function student(t: CalcTemplate, inst: CalcInstance) {
  const flow: FlowState = { nodes: [], edges: [] };
  const block = (id: string, data: BlockData) => {
    if (!flow.nodes.some((n) => n.id === id)) flow.nodes.push({ id, position: { x: 0, y: 0 }, data });
    return id;
  };
  const wire = (source: string, target: string, gap: string) =>
    flow.edges.push({ id: `${source}-${target}-${gap}`, source, target, targetHandle: gap });
  const number = (n: number | string) => block(`num${n}`, { kind: 'number', text: String(n) });
  const element = (symbol: string) => block(`el${symbol}`, { kind: 'element', symbol, table: 'gcse' });
  const sum = (id: string, terms: [string, number][]) => {
    block(id, { ...newBlock('arith', 'sum'), coefs: terms.map(([, n]) => String(n)) } as BlockData);
    terms.forEach(([source], i) => wire(source, id, `t${i + 1}`));
  };
  const times = (id: string, source: string, n: number) => {
    block(id, newBlock('arith', 'mul'));
    wire(source, id, 'a');
    wire(number(n), id, 'b');
  };
  const source = (ref: string): string => {
    if (ref.startsWith('#')) return number(ref.slice(1));
    if (ref.startsWith('n.')) return ref;
    const mass = inst.masses.find((m) => `g.${m.key}` === ref);
    if (!mass) return block(ref, { kind: 'given', chipId: ref });
    const atoms = [...atomsIn(mass.formula)];
    return atoms.length === 1 && atoms[0]![1] === 1 ? element(atoms[0]![0]) : ref;
  };
  const add = (id: string) => {
    const mass = inst.masses.find((m) => `g.${m.key}` === id);
    if (mass) {
      const atoms = [...atomsIn(mass.formula)];
      if (atoms.length > 1)
        sum(
          id,
          atoms.map(([s, n]) => [element(s), n]),
        );
      else times(id, element(atoms[0]![0]), atoms[0]![1]);
      return;
    }
    const node: GraphNode = t.reference.find((n) => n.id === id)!;
    const out = `n.${id}`;
    if (isFormulaNode(node)) {
      const data = newBlock('formula', node.formula) as Extract<BlockData, { kind: 'formula' }>;
      const steps = { ...data.steps };
      for (const [sym, ref] of Object.entries(node.inputs)) if (sym in steps) steps[sym] = Number(ref.slice(1));
      block(out, { ...data, solveFor: node.solveFor, steps });
      for (const [sym, ref] of Object.entries(node.inputs)) if (!(sym in steps)) wire(source(ref), out, sym);
    } else if (node.op === 'sum') {
      sum(
        out,
        node.inputs.map((ref, i) => [source(ref), node.coefs[i]!]),
      );
    } else if (node.op === 'scale') times(out, source(node.inputs[0]), node.coef);
    else {
      block(out, newBlock('arith', node.op));
      node.inputs.forEach((ref, i) => wire(source(ref), out, 'ab'[i]!));
    }
  };
  return { add, values: () => canvasValues({ flow, chips: chipsOf(inst) }) };
}

describe('the roadmap', () => {
  const marks = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { done: true, at: 1 }]));
  const lessons = GCSE_LESSONS.slice(0, 3);
  const [a, b, c] = lessons.map((l) => l.id) as [string, string, string];

  it('has every lesson in one section, in the order of the lessons', () => {
    expect(GCSE_SECTIONS.flatMap((s) => s.skills)).toEqual(GCSE_LESSONS.map((l) => l.skill));
  });

  it('goes on from the lesson last opened, past finished ones and round to any left out', () => {
    expect(nextStop(lessons, {}, null)).toBe(0);
    expect(nextStop(lessons, {}, 'not on this course')).toBe(0);
    expect(nextStop(lessons, {}, b)).toBe(1);
    // One of its two questions is not the whole lesson.
    expect(nextStop(lessons, marks(b), b)).toBe(1);
    expect(nextStop(lessons, marks(b, `${b}-own`), b)).toBe(2);
    expect(nextStop(lessons, marks(b, `${b}-own`, c, `${c}-own`), b)).toBe(0);
    expect(nextStop(lessons, marks(a, `${a}-own`, b, `${b}-own`, c, `${c}-own`), b)).toBe(-1);
  });
});

const examples = GCSE_LESSONS.flatMap((l) => l.examples.map((e) => ({ lesson: l, example: e, t: lessonTemplate(e) })));

describe('Learn mode', () => {
  it('has one lesson for each GCSE calculation type, not yet reviewed ones marked so', () => {
    expect(GCSE_LESSONS.map((l) => l.skill)).toEqual(GCSE_SKILLS);
    expect(new Set(GCSE_LESSONS.map((l) => l.id)).size).toBe(GCSE_LESSONS.length);
  });

  it('gives every course a lesson for each calculation on it, with nothing off the course', () => {
    for (const course of [ANY_COURSE, ...BOARD_IDS.flatMap(courseChoices)]) {
      const name = JSON.stringify(course);
      expect(
        lessonsFor(course).map((l) => l.skill),
        name,
      ).toEqual(GCSE_SKILLS.filter((s) => onCourse(course, s)));
      for (const l of lessonsFor(course))
        for (const s of lessonTemplate(exampleFor(l, course)!).skills!) expect(onCourse(course, s), name).toBe(true);
    }
  });

  it.each(examples)('$example.template: explains every step, and following the steps reaches the answer', ({ lesson, example, t }) => {
    expect(t.skills).toContain(lesson.skill);
    const inst = workedQuestion(t);
    const steps = coachSteps(t, inst);
    expect(steps.map((s) => s.id).sort()).toEqual(Object.keys(example.say).sort());
    for (const s of steps) expect(s.how, s.id).not.toMatch(/undefined|\{\d\}|[gn]\.\w/);

    const canvas = student(t, inst);
    expect([...stepsDone(steps, canvas.values())]).toEqual([]);
    steps.forEach((s, i) => {
      canvas.add(s.id);
      // Each step is ticked as it is built, and none before its turn.
      expect(
        steps.filter((x) => stepsDone(steps, canvas.values()).has(x.id)).map((x) => x.id),
        s.id,
      ).toEqual(steps.slice(0, i + 1).map((x) => x.id));
    });
    expect(slipOn(inst, steps, canvas.values())).toBeUndefined();
    const last = steps.find((s) => s.id === t.answer.node)!;
    const answer = canvas.values().find((v) => Math.abs(v.value / last.value.value - 1) < 1e-3)!;
    expect(checkAnswer(t, inst, answer, canvas.values()).correct).toBe(true);
  });

  it('ticks the steps before one that was reached another way', () => {
    const t = lessonTemplate(GCSE_LESSONS.find((l) => l.skill === 'titration')!.examples[0]!);
    const inst = workedQuestion(t);
    const steps = coachSteps(t, inst);
    expect([...stepsDone(steps, [inst.expected])].sort()).toEqual(['c', 'n', 'nA']);
  });

  it('names a common slip as soon as its value is on the canvas', () => {
    const t = lessonTemplate(GCSE_LESSONS.find((l) => l.skill === 'formula-mass')!.examples[0]!);
    const inst = workedQuestion(t);
    expect(slipOn(inst, coachSteps(t, inst), [inst.misconceptionValues[0]!.q])).toMatch(/outside the bracket/);
  });

  it('then deals the same type with other numbers', () => {
    for (const { t } of examples)
      for (const seed of [1, 2, 99]) expect(ownQuestion(t, seed).expected.value, t.id).not.toBe(workedQuestion(t).expected.value);
  });
});
