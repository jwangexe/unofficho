import { describe, expect, test } from 'vitest';
import { MECHANISMS } from '@/data/mechanisms';
import { equationTargets, massBalanceTarget, stepTerms } from '@/engine/derive';
import { conc, type Choice } from '@/engine/mechanism';
import {
  canvasSupported,
  checkCanvas,
  coefficientsFrom,
  equationSpecies,
  equationTex,
  paletteFor,
  rateGaps,
  rateReady,
  signature,
  solveOrder,
  solveView,
  substitutionGaps,
  type CanvasState,
  type Gap,
  type MechBlock,
} from '@/features/mechanisms/canvas/model';
import {
  addNode,
  applyCheck,
  connect,
  deleteNode,
  initialCanvas,
  pickFinal,
  place,
  removeWire,
  setBlock,
  setCoef,
  useMechCanvas,
  wireEditable,
} from '@/features/mechanisms/canvas/store';

const m = (id: string) => MECHANISMS.find((x) => x.id === id)!;

describe('mechanism canvas model basics', () => {
  test('canvasSupported is false only for competitive inhibition', () => {
    for (const mech of MECHANISMS)
      for (const c of mech.challenges) expect(canvasSupported(mech, c)).toBe(mech.id !== 'mech-competitive-inhibition');
  });
  test('solveOrder puts I1 before I2', () => {
    expect(solveOrder(m('mech-two-intermediates'), { ss: ['I1', 'I2'], pe: [] })).toEqual(['[I1]', '[I2]']);
    expect(solveOrder(m('mech-competitive-inhibition'), { ss: ['ES', 'EI'], pe: [] })).toBeNull();
  });
  test('coefficientsFrom sums signed arrow coefficients per term', () => {
    // mech-consecutive terms: 0 step 1 forward, 1 step 1 backward, 2 step 2
    const nodes = [0, 1, 2].map((i) => ({ id: `t${i}`, block: { kind: 'term', index: i }, x: 0, y: 0 }) as const);
    const ss = { id: 'e', block: { kind: 'ss', species: 'I' }, x: 0, y: 0 } as const;
    const wires = [
      { id: 'w0', source: 't0', target: 'e', gap: 'formed', coef: 1 },
      { id: 'w1', source: 't1', target: 'e', gap: 'used', coef: 1 },
      { id: 'w2', source: 't2', target: 'e', gap: 'used', coef: 2 },
    ] as const;
    expect(coefficientsFrom(m('mech-consecutive'), 'e', wires, [...nodes, ss])).toEqual([1, -1, -2]);
  });
  test('substitution gaps come from the equation before the mass balance', () => {
    expect(substitutionGaps(m('mech-michaelis-menten'), { ss: ['ES'], pe: [] }, 'ES')).toEqual(['[E]']);
    expect(substitutionGaps(m('mech-two-intermediates'), { ss: ['I1', 'I2'], pe: [] }, 'I2')).toEqual(['[I1]']);
    expect(substitutionGaps(m('mech-consecutive'), { ss: ['I'], pe: [] }, 'I')).toEqual([]);
  });
  test('rate gaps are the solved intermediates (and the free species) in the rate', () => {
    expect(rateGaps(m('mech-consecutive'), { ss: ['I'], pe: [] })).toEqual(['[I]']);
    expect(rateGaps(m('mech-michaelis-menten'), { ss: ['ES'], pe: [] })).toEqual(['[ES]']);
  });
});

const M = m;
const SS_I: Choice = { ss: ['I'], pe: [] };
const PE_0: Choice = { ss: [], pe: [0] };
const SS_TWO: Choice = { ss: ['I1', 'I2'], pe: [] };

/** An empty canvas: a term block t0..tn per rate term, and the rate block 'r'. */
function build(mechId: string): CanvasState {
  const nodes = stepTerms(M(mechId)).map((_, i) => ({ id: `t${i}`, block: { kind: 'term', index: i } as MechBlock, x: 0, y: 0 }));
  return {
    nodes: [...nodes, { id: 'r', block: { kind: 'rate' }, x: 0, y: 0 }],
    wires: [],
    locked: [],
    placed: {},
    slips: 0,
    lastSignature: '',
    messages: {},
  };
}
const add = (s: CanvasState, id: string, block: MechBlock): CanvasState => ({ ...s, nodes: [...s.nodes, { id, block, x: 0, y: 0 }] });
const wire = (s: CanvasState, source: string, target: string, gap: Gap, coef: 1 | 2 = 1): CanvasState => ({
  ...s,
  wires: [...s.wires, { id: `${source}>${target}:${gap}:${s.wires.length}`, source, target, gap, coef }],
});
const wireId = (s: CanvasState, source: string, target: string, gap: Gap) =>
  s.wires.find((w) => w.source === source && w.target === target && w.gap === gap)!.id;

/** Press Check: what the store will do with checkCanvas's result. */
function press(mechId: string, choice: Choice, s: CanvasState, seed = 1): CanvasState {
  return applyCheck(s, checkCanvas(M(mechId), choice, s, seed));
}

/** Wire the true equation for a target into the equation block `id`. */
function wireEquation(s: CanvasState, mechId: string, choice: Choice, species: string, id: string): CanvasState {
  const t = equationTargets(M(mechId), choice).find((x) => x.species === species)!;
  s = add(s, id, t.kind === 'ss' ? { kind: 'ss', species } : { kind: 'pe', step: t.step! });
  t.coefficients.forEach((c, i) => {
    if (c !== 0)
      s = wire(s, `t${i}`, id, t.kind === 'ss' ? (c > 0 ? 'formed' : 'used') : c > 0 ? 'forward' : 'backward', Math.abs(c) as 1 | 2);
  });
  return s;
}

/** Place every chip of a Solve block where the true derivation puts it. */
function placeAll(s: CanvasState, mechId: string, choice: Choice, id: string): CanvasState {
  const v = solveView(M(mechId), choice, s, id, 1);
  if (v.state !== 'chips') throw new Error(`${id} shows no chips`);
  return { ...s, placed: { ...s.placed, [id]: Object.fromEntries(v.step.chips.map((c) => [c.key, c.place])) } };
}

function wrongEquationState(): CanvasState {
  let s = add(build('mech-consecutive'), 'e', { kind: 'ss', species: 'I' });
  s = wire(wire(s, 't0', 'e', 'formed'), 't1', 'e', 'formed'); // backward step put in "formed"
  return s;
}

describe('mechanism canvas Check', () => {
  test('equationSpecies reads the species of an equation block', () => {
    expect(equationSpecies(M('mech-consecutive'), SS_I, { kind: 'ss', species: 'I' })).toBe('I');
    expect(equationSpecies(M('mech-consecutive'), PE_0, { kind: 'pe', step: 0 })).toBe('I');
    expect(equationSpecies(M('mech-consecutive'), PE_0, { kind: 'pe', step: null })).toBeNull();
    expect(equationSpecies(M('mech-consecutive'), SS_I, { kind: 'solve' })).toBeNull();
  });

  test('a wrong steady-state equation costs a slip and puts the hint on the wire', () => {
    const s = wrongEquationState();
    const r = checkCanvas(M('mech-consecutive'), SS_I, s, 1);
    expect(r.wrong).toBe(true);
    expect(r.locked).not.toContain('e');
    expect(r.messages[wireId(s, 't1', 'e', 'formed')]).toMatch(/uses up/);
    expect(r.messages.e).toMatch(/Step 2 uses up/); // no wire from step 2: the hint goes on the block
  });

  test('missing pieces are notes, not slips', () => {
    const r = checkCanvas(M('mech-consecutive'), SS_I, build('mech-consecutive'), 1);
    expect(r.wrong).toBe(false);
    expect(r.notes).toContain('You need an equation for each approximation in the question.');
    expect(r.notes).toContain('Some gaps are still empty.');
    expect(r.locked).toEqual([]);
  });

  test('Check twice without changes adds nothing', () => {
    const s0 = wrongEquationState();
    const r = checkCanvas(M('mech-consecutive'), SS_I, s0, 1);
    const s1 = { ...s0, lastSignature: signature(s0), messages: r.messages, locked: r.locked };
    const again = checkCanvas(M('mech-consecutive'), SS_I, s1, 1);
    expect(again.wrong).toBe(false);
    expect(again.messages).toEqual(r.messages);
    expect(again.locked).toEqual(r.locked);
  });

  test('signature ignores positions', () => {
    const s = wrongEquationState();
    expect(signature({ ...s, nodes: s.nodes.map((n) => ({ ...n, x: n.x + 50 })) })).toBe(signature(s));
    expect(signature(wire(s, 't2', 'e', 'used'))).not.toBe(signature(s));
  });

  test('the wrong species asks for the one in the question; a second block for a target is only a note', () => {
    let s = add(build('mech-two-intermediates'), 'a', { kind: 'ss', species: 'I1' });
    s = add(s, 'b', { kind: 'ss', species: 'I1' });
    s = wire(wire(s, 't0', 'b', 'formed'), 't0', 'a', 'formed');
    const wrongSpecies = checkCanvas(M('mech-two-intermediates'), { ss: ['I2'], pe: [0] }, s, 1);
    expect(wrongSpecies.wrong).toBe(true);
    expect(wrongSpecies.messages.a).toMatch(/^The question asks for .*I_2.* in steady state and step 1 as a fast pre-equilibrium\.$/);

    let ok = wireEquation(build('mech-consecutive'), 'mech-consecutive', SS_I, 'I', 'e');
    ok = wireEquation(ok, 'mech-consecutive', SS_I, 'I', 'e2');
    const r = checkCanvas(M('mech-consecutive'), SS_I, ok, 1);
    expect(r.wrong).toBe(false);
    expect(r.locked).toContain('e');
    expect(r.locked).not.toContain('e2');
    expect(r.messages.e2).toBe('There is already an equation for $\\mathrm{I}$.');
    expect(r.notes).toContain('There is already an equation for $\\mathrm{I}$.');
  });

  test('locked blocks stay locked and are not judged again', () => {
    let s = press('mech-consecutive', SS_I, wireEquation(build('mech-consecutive'), 'mech-consecutive', SS_I, 'I', 'e'));
    expect(s.locked).toEqual(['e']);
    s = wire(add(s, 'x', { kind: 'ss', species: 'I' }), 't0', 'x', 'formed');
    const r = checkCanvas(M('mech-consecutive'), SS_I, s, 1);
    expect(r.locked).toEqual(['e']);
    expect(r.messages.e).toBeUndefined();
    expect(r.messages.x).toBe('There is already an equation for $\\mathrm{I}$.');
    // A deleted locked block drops out of the list.
    expect(checkCanvas(M('mech-consecutive'), SS_I, { ...s, nodes: s.nodes.filter((n) => n.id !== 'e') }, 1).locked).toEqual([]);
  });

  test('a pre-equilibrium written either way round is right', () => {
    let a = add(build('mech-consecutive'), 'p', { kind: 'pe', step: 0 });
    a = wire(wire(a, 't0', 'p', 'forward'), 't1', 'p', 'backward');
    let b = add(build('mech-consecutive'), 'p', { kind: 'pe', step: 0 });
    b = wire(wire(b, 't0', 'p', 'backward'), 't1', 'p', 'forward');
    for (const s of [a, b]) {
      const r = checkCanvas(M('mech-consecutive'), PE_0, s, 1);
      expect(r.wrong).toBe(false);
      expect(r.locked).toContain('p');
    }
  });

  test('the mass balance is judged on its signs', () => {
    const mm = { ss: ['ES'], pe: [] };
    const wrong = checkCanvas(
      M('mech-michaelis-menten'),
      mm,
      add(build('mech-michaelis-menten'), 'mb', { kind: 'mb', coefficients: [1, 1] }),
      1,
    );
    expect(wrong.wrong).toBe(true);
    expect(wrong.messages.mb).toBe('Check the signs: [E] is the total minus the others.');
    const right = checkCanvas(
      M('mech-michaelis-menten'),
      mm,
      add(build('mech-michaelis-menten'), 'mb', { kind: 'mb', coefficients: [1, -1] }),
      1,
    );
    expect(right.wrong).toBe(false);
    expect(right.locked).toContain('mb');
  });

  test('Solve chips wait for a locked equation with every sub gap filled, and ignore wrong arrows', () => {
    const mech = M('mech-two-intermediates');
    let s = wireEquation(build('mech-two-intermediates'), 'mech-two-intermediates', SS_TWO, 'I1', 'e1');
    s = wireEquation(s, 'mech-two-intermediates', SS_TWO, 'I2', 'e2');
    s = wire(add(s, 's2', { kind: 'solve' }), 'e2', 's2', 'eq');
    expect(solveView(mech, SS_TWO, s, 's2', 1)).toEqual({ state: 'waiting' }); // equation not yet locked
    s = press('mech-two-intermediates', SS_TWO, s);
    expect(s.locked).toEqual(expect.arrayContaining(['e1', 'e2']));
    expect(solveView(mech, SS_TWO, s, 's2', 1)).toEqual({ state: 'waiting' }); // its [I1] gap is empty
    s = wire(s, 't0', 'e2', 'sub:[I1]'); // from a term block: the wrong source
    const v = solveView(mech, SS_TWO, s, 's2', 1);
    expect(v.state).toBe('chips');
    if (v.state === 'chips') {
      expect(v.species).toBe('[I2]');
      expect(v.step.species).toBe('[I2]');
    }
    const r = checkCanvas(mech, SS_TWO, s, 1);
    expect(r.wrong).toBe(true);
    expect(r.messages[wireId(s, 't0', 'e2', 'sub:[I1]')]).toBe('This needs [I1] from its Solve block.');
  });

  test('the free enzyme comes from the mass balance, which has no Solve block', () => {
    const ES: Choice = { ss: ['ES'], pe: [] };
    let s = press('mech-michaelis-menten', ES, wireEquation(build('mech-michaelis-menten'), 'mech-michaelis-menten', ES, 'ES', 'e'));
    s = wire(s, 't0', 'e', 'sub:[E]');
    const r = checkCanvas(M('mech-michaelis-menten'), ES, s, 1);
    expect(r.messages[wireId(s, 't0', 'e', 'sub:[E]')]).toBe('This needs [E] from the Mass balance block.');
  });

  test('wires into an unlocked equation are not judged', () => {
    let s = wireEquation(build('mech-two-intermediates'), 'mech-two-intermediates', SS_TWO, 'I2', 'e2');
    s = wire(s, 't0', 'e2', 'sub:[I1]');
    const r = checkCanvas(M('mech-two-intermediates'), SS_TWO, s, 1);
    expect(r.wrong).toBe(false);
    expect(r.messages[wireId(s, 't0', 'e2', 'sub:[I1]')]).toBeUndefined();
  });

  test('Solve chips match the stacked derivation and misplaced chips are flagged', () => {
    let s = press('mech-consecutive', SS_I, wireEquation(build('mech-consecutive'), 'mech-consecutive', SS_I, 'I', 'e'));
    s = wire(add(s, 's', { kind: 'solve' }), 'e', 's', 'eq');
    const v = solveView(M('mech-consecutive'), SS_I, s, 's', 7);
    if (v.state !== 'chips') throw new Error('no chips');
    // Same seed, same chip order: stable across renders.
    expect(solveView(M('mech-consecutive'), SS_I, s, 's', 7)).toEqual(v);
    const top = v.step.chips.find((c) => c.place === 'top')!;
    s = { ...s, placed: { s: { [top.key]: 'bottom' } } };
    const r = checkCanvas(M('mech-consecutive'), SS_I, s, 7);
    expect(r.wrong).toBe(true);
    expect(r.messages[`s:${top.key}`]).toBe('misplaced');
    expect(r.locked).not.toContain('s');
  });

  test('a second Solve on the same equation is a duplicate and costs nothing', () => {
    let s = press('mech-consecutive', SS_I, wireEquation(build('mech-consecutive'), 'mech-consecutive', SS_I, 'I', 'e'));
    s = wire(add(s, 's1', { kind: 'solve' }), 'e', 's1', 'eq');
    s = wire(add(s, 's2', { kind: 'solve' }), 'e', 's2', 'eq');
    expect(solveView(M('mech-consecutive'), SS_I, s, 's2', 1)).toEqual({ state: 'duplicate' });
    s = placeAll(s, 'mech-consecutive', SS_I, 's1');
    const r = checkCanvas(M('mech-consecutive'), SS_I, s, 1);
    expect(r.wrong).toBe(false);
    expect(r.locked).toContain('s1');
    expect(r.locked).not.toContain('s2');
    // Shown once, muted, by the block itself: not a Check message or note (M2).
    expect(r.messages.s2).toBeUndefined();
    expect(r.notes.join(' ')).not.toMatch(/already solved/);
    // A duplicate's arrow into the rate is the wrong source.
    s = wire(press('mech-consecutive', SS_I, s), 's2', 'r', 'sub:[I]');
    expect(checkCanvas(M('mech-consecutive'), SS_I, s, 1).wrong).toBe(true);
    expect(rateReady(M('mech-consecutive'), SS_I, s)).toBe(false);
  });
});

describe('mechanism canvas store', () => {
  const CONS = 'mech-consecutive';

  /** An equation e for I, locked, with a Solve block s on it, locked too. */
  function lockedPair(): CanvasState {
    let s = wireEquation(build(CONS), CONS, SS_I, 'I', 'e');
    s = press(CONS, SS_I, s);
    s = wire(add(s, 's', { kind: 'solve' }), 'e', 's', 'eq');
    s = press(CONS, SS_I, s);
    s = press(CONS, SS_I, placeAll(s, CONS, SS_I, 's'));
    return s;
  }

  test('initialCanvas lays out the terms in a column and the rate block beside them, or below on a phone', () => {
    const mech = M(CONS);
    const n = stepTerms(mech).length;
    const wide = initialCanvas(mech, SS_I, false);
    expect(wide.nodes.map((x) => x.block.kind)).toEqual([...Array(n).fill('term'), 'rate']);
    expect(wide.nodes.slice(0, n).map((x) => [x.x, x.y])).toEqual([...Array(n).keys()].map((i) => [0, i * 64]));
    expect(wide.nodes[n]).toMatchObject({ x: 520, y: 0 });
    expect(new Set(wide.nodes.map((x) => x.id)).size).toBe(n + 1);
    expect(wide).toMatchObject({ wires: [], locked: [], placed: {}, slips: 0, messages: {} });
    expect(initialCanvas(mech, SS_I, true).nodes[n]).toMatchObject({ x: 0, y: n * 64 + 24 });
  });

  test('addNode gives counter ids that never repeat, even after a delete', () => {
    let s = initialCanvas(M(CONS), SS_I, false);
    s = addNode(s, { kind: 'ss', species: null }, { x: 10, y: 20 });
    const a = s.nodes[s.nodes.length - 1]!;
    expect(a).toMatchObject({ x: 10, y: 20, block: { kind: 'ss', species: null } });
    s = addNode(s, { kind: 'solve' }, { x: 0, y: 0 });
    const b = s.nodes[s.nodes.length - 1]!;
    expect(b.id).not.toBe(a.id);
    s = deleteNode(s, a.id);
    expect(addNode(s, { kind: 'solve' }, { x: 0, y: 0 }).nodes.map((x) => x.id)).toEqual([...s.nodes.map((x) => x.id), expect.any(String)]);
  });

  test('deleting a locked equation unlocks the Solve block that used it', () => {
    let s = lockedPair();
    expect(s.locked).toEqual(expect.arrayContaining(['e', 's']));
    s = { ...s, messages: { s: 'x', e: 'y' } };
    const next = deleteNode(s, 'e');
    expect(next.nodes.some((n) => n.id === 'e')).toBe(false);
    expect(next.locked).not.toContain('e');
    expect(next.locked).not.toContain('s');
    expect(next.wires.some((w) => w.source === 'e' || w.target === 'e')).toBe(false);
    expect(next.placed.s).toBeUndefined();
    expect(next.messages).toEqual({});
    // the next Check just judges the new state
    expect(() => checkCanvas(M(CONS), SS_I, next, 1)).not.toThrow();
  });

  test('deleting leaves unrelated locked blocks locked, and term and rate blocks cannot be deleted', () => {
    let s = lockedPair();
    s = add(s, 'x', { kind: 'solve' });
    expect(deleteNode(s, 'x').locked).toEqual(s.locked);
    expect(deleteNode(s, 't0')).toBe(s);
    expect(deleteNode(s, 'r')).toBe(s);
    expect(deleteNode(s, 'nope')).toBe(s);
  });

  test('locked blocks refuse new arrows and coefficient changes', () => {
    const s = lockedPair();
    expect(s.locked).toContain('e');
    expect(connect(s, { source: 't2', target: 'e', gap: 'formed' })).toBe(s);
    expect(setCoef(s, wireId(s, 't0', 'e', 'formed'))).toBe(s);
    expect(removeWire(s, wireId(s, 't0', 'e', 'formed'))).toBe(s);
    expect(setBlock(s, 'e', { kind: 'ss', species: null })).toBe(s);
    expect(place(s, 's', Object.keys(s.placed.s!)[0]!)).toBe(s);
  });

  test('eq gaps take one arrow, formed gaps take many', () => {
    let s = add(add(add(build(CONS), 'e1', { kind: 'ss', species: 'I' }), 'e2', { kind: 'ss', species: 'I' }), 's', { kind: 'solve' });
    s = connect(s, { source: 'e1', target: 's', gap: 'eq' });
    s = connect(s, { source: 'e2', target: 's', gap: 'eq' });
    expect(s.wires.filter((w) => w.target === 's').map((w) => w.source)).toEqual(['e2']);
    s = connect(s, { source: 't0', target: 'e1', gap: 'formed' });
    s = connect(s, { source: 't1', target: 'e1', gap: 'formed' });
    expect(s.wires.filter((w) => w.target === 'e1')).toHaveLength(2);
    // the same source into the same gap twice adds nothing
    expect(connect(s, { source: 't0', target: 'e1', gap: 'formed' })).toBe(s);
    // sub: gaps take one arrow each
    s = add(add(s, 'a', { kind: 'solve' }), 'b', { kind: 'solve' });
    s = connect(s, { source: 'a', target: 'e1', gap: 'sub:[X]' });
    s = connect(s, { source: 'b', target: 'e1', gap: 'sub:[X]' });
    expect(s.wires.filter((w) => w.gap === 'sub:[X]').map((w) => w.source)).toEqual(['b']);
    // new wires start at coefficient 1 and get fresh ids
    expect(new Set(s.wires.map((w) => w.id)).size).toBe(s.wires.length);
    expect(s.wires.every((w) => w.coef === 1)).toBe(true);
  });

  test('setCoef flips a term arrow between 1 and 2', () => {
    let s = connect(add(build(CONS), 'e', { kind: 'ss', species: 'I' }), { source: 't0', target: 'e', gap: 'formed' });
    const id = s.wires[0]!.id;
    s = setCoef(s, id);
    expect(s.wires[0]!.coef).toBe(2);
    expect(setCoef(s, id).wires[0]!.coef).toBe(1);
  });

  test('changing a Check-relevant thing clears the messages on that block and its arrows only', () => {
    let s = connect(add(build(CONS), 'e', { kind: 'ss', species: 'I' }), { source: 't0', target: 'e', gap: 'formed' });
    s = connect(s, { source: 't1', target: 'e', gap: 'used' });
    const [w0, w1] = s.wires.map((w) => w.id);
    s = { ...s, messages: { e: 'a', [w0!]: 'b', [w1!]: 'c', other: 'd' } };
    s = setCoef(s, w0!);
    expect(s.messages).toEqual({ other: 'd' });
  });

  test('changing an equation block drops its stale substitution arrows', () => {
    let s = add(add(build('mech-two-intermediates'), 'e', { kind: 'ss', species: 'I2' }), 'm', { kind: 'solve' });
    s = connect(s, { source: 'm', target: 'e', gap: 'sub:[I1]' });
    s = connect(s, { source: 't0', target: 'e', gap: 'formed' });
    s = setBlock(s, 'e', { kind: 'ss', species: 'I1' });
    expect(s.wires.map((w) => w.gap)).toEqual(['formed']);
    expect(s.nodes.find((n) => n.id === 'e')!.block).toEqual({ kind: 'ss', species: 'I1' });
  });

  test('place cycles top, bottom, none, top', () => {
    let s = add(build(CONS), 's', { kind: 'solve' });
    const seen = [];
    for (let i = 0; i < 4; i++) {
      s = place(s, 's', 'c1');
      seen.push(s.placed.s!.c1);
    }
    expect(seen).toEqual(['top', 'bottom', 'none', 'top']);
  });

  test('applyCheck adds one slip for a wrong block, none for a repeat, and keeps the notes of the last real Check', () => {
    const s0 = wrongEquationState();
    const s1 = applyCheck(s0, checkCanvas(M(CONS), SS_I, s0, 1));
    expect(s1.slips).toBe(1);
    expect(s1.lastSignature).toBe(signature(s0));
    expect(Object.keys(s1.messages).length).toBeGreaterThan(0);
    const again = applyCheck(s1, checkCanvas(M(CONS), SS_I, s1, 1));
    expect(again.slips).toBe(1);
    expect(again.messages).toEqual(s1.messages);

    // notes survive a repeat Check but are replaced by a new one
    const n0 = add(build(CONS), 'e', { kind: 'ss', species: 'I' });
    const n1 = applyCheck(n0, checkCanvas(M(CONS), SS_I, n0, 1));
    expect(n1.notes?.length).toBeGreaterThan(0);
    expect(n1.slips).toBe(0);
    expect(applyCheck(n1, checkCanvas(M(CONS), SS_I, n1, 1)).notes).toEqual(n1.notes);
    const n2 = { ...n1, nodes: n1.nodes.filter((n) => n.id !== 'e') };
    const n3 = applyCheck(n2, checkCanvas(M(CONS), SS_I, n2, 1));
    expect(n3.notes).toContain('You need an equation for each approximation in the question.');
    expect(n3.notes).not.toEqual(n1.notes);
  });

  test("flipping a coefficient and back, then Check, shows the last Check's messages again with no extra slip", () => {
    const s0 = wrongEquationState();
    const s1 = applyCheck(s0, checkCanvas(M(CONS), SS_I, s0, 1));
    const id = s1.wires[0]!.id;
    const edited = setCoef(s1, id);
    expect(edited.messages).toEqual({});
    const back = setCoef(edited, id);
    expect(signature(back)).toBe(s1.lastSignature);
    const s2 = applyCheck(back, checkCanvas(M(CONS), SS_I, back, 1));
    expect(s2.messages).toEqual(s1.messages);
    expect(s2.slips).toBe(1);
  });

  test('setBlock with the same block changes nothing', () => {
    let s = add(add(build('mech-two-intermediates'), 'e', { kind: 'ss', species: 'I2' }), 'm', { kind: 'solve' });
    s = connect(s, { source: 'm', target: 'e', gap: 'sub:[I1]' });
    s = { ...s, messages: { e: 'x' } };
    expect(setBlock(s, 'e', { kind: 'ss', species: 'I2' })).toBe(s);
  });

  test('pickFinal records the final pick', () => {
    expect(pickFinal(build(CONS), 2).finalPick).toBe(2);
  });

  test('the store keeps a card by key', () => {
    const s = build(CONS);
    useMechCanvas.getState().set('k', s);
    expect(useMechCanvas.getState().cards.k).toBe(s);
  });
});

describe('mechanism canvas palette', () => {
  test('palette offers only what the mechanism needs', () => {
    expect(paletteFor(M('mech-lindemann'))).toEqual(['ss', 'pe', 'solve']);
    expect(paletteFor(M('mech-michaelis-menten'))).toEqual(['ss', 'pe', 'mb', 'solve']);
    expect(paletteFor(M('mech-radical-polymerisation'))).toEqual(['ss', 'solve']);
  });
});

/* ------------------------------------------------------------------------------------------------------------------
 * Everything below drives the canvas only through the store's reducers, as the canvas does: addNode, setBlock,
 * connect, setCoef, place, removeWire, deleteNode, and applyCheck(checkCanvas(...)).
 */

/** A canvas as the card starts it, and helpers that act on it the way taps do. */
function desk(mechId: string, choice?: Choice) {
  const mech = M(mechId);
  const ch = choice ?? mech.challenges[0]!;
  const d = {
    mech,
    choice: ch,
    s: initialCanvas(mech, ch, false),
    term: (i: number) => d.s.nodes.find((n) => n.block.kind === 'term' && n.block.index === i)!.id,
    get rate() {
      return d.s.nodes.find((n) => n.block.kind === 'rate')!.id;
    },
    /** Add a block from the palette and return its id. */
    add(block: MechBlock): string {
      d.s = addNode(d.s, block, { x: 0, y: 0 });
      return d.s.nodes.at(-1)!.id;
    },
    connect(source: string, target: string, gap: Gap) {
      d.s = connect(d.s, { source, target, gap });
      return d.s.wires.find((w) => w.source === source && w.target === target && w.gap === gap)?.id;
    },
    check(seed = 1) {
      d.s = applyCheck(d.s, checkCanvas(d.mech, d.choice, d.s, seed));
      return d.s;
    },
    /** An equation block for target `species`, chosen from its dropdown and wired from the right rate terms. */
    equation(species: string): string {
      const t = equationTargets(d.mech, d.choice).find((x) => x.species === species)!;
      const id = d.add(t.kind === 'ss' ? { kind: 'ss', species: null } : { kind: 'pe', step: null });
      d.s = setBlock(d.s, id, t.kind === 'ss' ? { kind: 'ss', species } : { kind: 'pe', step: t.step! });
      t.coefficients.forEach((c, i) => {
        if (c === 0) return;
        const gap: Gap = t.kind === 'ss' ? (c > 0 ? 'formed' : 'used') : c > 0 ? 'forward' : 'backward';
        const w = d.connect(d.term(i), id, gap)!;
        if (Math.abs(c) === 2) d.s = setCoef(d.s, w);
      });
      return id;
    },
    /** Tap every chip of a Solve block into the place the true derivation puts it. */
    solve(id: string, seed = 1) {
      const v = solveView(d.mech, d.choice, d.s, id, seed);
      if (v.state !== 'chips') throw new Error(`${id} shows no chips (${v.state})`);
      for (const c of v.step.chips) for (let k = 0; k < { top: 1, bottom: 2, none: 0 }[c.place]; k++) d.s = place(d.s, id, c.key);
    },
  };
  return d;
}

const subWire = (s: CanvasState, target: string, x: string) => s.wires.find((w) => w.target === target && w.gap === `sub:${x}`);

describe('mechanism canvas worked examples, through the store', () => {
  test.each([
    ['mech-consecutive', undefined],
    ['mech-consecutive', PE_0],
    ['mech-michaelis-menten', undefined],
    ['mech-two-intermediates', undefined],
  ] as [string, Choice | undefined][])('%s %j: empty canvas to the right rate, no slips', (id, choice) => {
    const d = desk(id, choice);
    const { mech } = d;
    const mb = massBalanceTarget(mech);
    const eq: Record<string, string> = {};
    for (const t of equationTargets(mech, d.choice)) eq[conc(t.species)] = d.equation(t.species);
    let mbId: string | undefined;
    if (mb) {
      mbId = d.add({ kind: 'mb', coefficients: mb.parts.map(() => 0) });
      d.s = setBlock(d.s, mbId, { kind: 'mb', coefficients: mb.coefficients });
    }
    d.check();
    expect(d.s.locked).toHaveLength(equationTargets(mech, d.choice).length + (mb ? 1 : 0));

    const solveOf: Record<string, string> = {};
    const from = (x: string) => (mb && x === mb.free ? mbId! : solveOf[x]!);
    for (const x of solveOrder(mech, d.choice)!) {
      // Substitute into the (locked) equation's gaps: the arrows must go in.
      for (const g of substitutionGaps(mech, d.choice, x.slice(1, -1))) {
        d.connect(from(g), eq[x]!, `sub:${g}`);
        expect(subWire(d.s, eq[x]!, g)?.source).toBe(from(g));
      }
      solveOf[x] = d.add({ kind: 'solve' });
      d.connect(eq[x]!, solveOf[x], 'eq');
      d.solve(solveOf[x]);
      expect(rateReady(mech, d.choice, d.s)).toBe(false);
      d.check();
      expect(d.s.locked).toContain(solveOf[x]);
    }
    for (const g of rateGaps(mech, d.choice)) d.connect(from(g), d.rate, `sub:${g}`);
    // No rate-law options before a Check has seen the Rate's arrows (I3).
    expect(rateReady(mech, d.choice, d.s)).toBe(false);
    d.check();
    expect(rateReady(mech, d.choice, d.s)).toBe(true);
    expect(d.s.slips).toBe(0);
    expect(Object.keys(d.s.messages)).toEqual([]);
  });
});

describe('mechanism canvas final-review fixes', () => {
  test('C1: a locked equation takes, loses and swaps arrows in its sub: gaps; its term arrows and dropdown stay locked', () => {
    const d = desk('mech-two-intermediates');
    const e2 = d.equation('I2');
    d.check();
    expect(d.s.locked).toContain(e2);
    const a = d.add({ kind: 'solve' });
    const b = d.add({ kind: 'solve' });
    const w = d.connect(a, e2, 'sub:[I1]');
    expect(w).toBeDefined();
    expect(
      wireEditable(
        d.s,
        d.s.wires.find((x) => x.id === w)!,
      ),
    ).toBe(true);
    d.connect(b, e2, 'sub:[I1]'); // a new arrow replaces the old one
    expect(subWire(d.s, e2, '[I1]')?.source).toBe(b);
    const before = d.s;
    d.s = removeWire(d.s, subWire(d.s, e2, '[I1]')!.id);
    expect(d.s).not.toBe(before);
    expect(subWire(d.s, e2, '[I1]')).toBeUndefined();
    // Term arrows, coefficients and the dropdown stay locked.
    const term = d.s.wires.find((x) => x.target === e2 && x.gap !== 'eq' && !x.gap.startsWith('sub:'))!;
    expect(wireEditable(d.s, term)).toBe(false);
    expect(removeWire(d.s, term.id)).toBe(d.s);
    expect(setCoef(d.s, term.id)).toBe(d.s);
    expect(connect(d.s, { source: d.term(0), target: e2, gap: 'used' })).toBe(d.s);
    expect(setBlock(d.s, e2, { kind: 'ss', species: 'I1' })).toBe(d.s);
  });

  test('C1: deleting the middle of a chain resets what is built on it, and keeps what is upstream', () => {
    // e1 → s1 → e2 (its [I1] gap) → s2 → Rate.
    const d = desk('mech-two-intermediates');
    const e1 = d.equation('I1');
    const e2 = d.equation('I2');
    d.check();
    const s1 = d.add({ kind: 'solve' });
    d.connect(e1, s1, 'eq');
    d.solve(s1);
    d.check();
    d.connect(s1, e2, 'sub:[I1]');
    const s2 = d.add({ kind: 'solve' });
    d.connect(e2, s2, 'eq');
    d.solve(s2);
    d.check();
    d.connect(s2, d.rate, 'sub:[I2]');
    d.check();
    expect(d.s.locked).toEqual(expect.arrayContaining([e1, e2, s1, s2]));
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);

    d.s = deleteNode(d.s, s1);
    expect(d.s.nodes.some((n) => n.id === s1)).toBe(false);
    expect(d.s.wires.some((w) => w.source === s1 || w.target === s1)).toBe(false);
    // Upstream, and the equation whose substitution gap lost its arrow, keep their locks (the lock covers term arrows only).
    expect(d.s.locked).toContain(e1);
    expect(d.s.locked).toContain(e2);
    // The Solve built on e2 is reset; its arrow into the rate stays (the Rate block is never locked).
    expect(d.s.locked).not.toContain(s2);
    expect(d.s.placed[s2]).toBeUndefined();
    expect(subWire(d.s, d.rate, '[I2]')?.source).toBe(s2);
    expect(solveView(d.mech, d.choice, d.s, s2, 1).state).toBe('waiting');
    expect(rateReady(d.mech, d.choice, d.s)).toBe(false);
  });

  test('M3: an equation unlocked by a reset loses its substitution arrows', () => {
    const d = desk('mech-two-intermediates');
    const e2 = d.equation('I2');
    const x = d.add({ kind: 'solve' });
    d.connect(x, e2, 'formed'); // a stray arrow: ignored by the equation, but e2 is downstream of x
    d.check();
    expect(d.s.locked).toContain(e2);
    const s1 = d.add({ kind: 'solve' });
    d.connect(s1, e2, 'sub:[I1]');
    expect(subWire(d.s, e2, '[I1]')?.source).toBe(s1);
    d.s = deleteNode(d.s, x);
    expect(d.s.locked).not.toContain(e2);
    expect(subWire(d.s, e2, '[I1]')).toBeUndefined();
  });

  test('I2: an arrow from a Solve that shows no terms yet is not judged: a note, no slip, no message', () => {
    const d = desk('mech-consecutive');
    const e = d.equation('I');
    const s = d.add({ kind: 'solve' });
    d.connect(e, s, 'eq');
    const w = d.connect(s, d.rate, 'sub:[I]')!;
    d.check();
    expect(d.s.slips).toBe(0);
    expect(d.s.messages[w]).toBeUndefined();
    expect(d.s.notes).toContain('An arrow from a Solve block is checked once that block shows its terms.');
    expect(d.s.locked).toContain(e);
    d.solve(s);
    d.check();
    expect(d.s.slips).toBe(0);
    expect(d.s.locked).toContain(s);
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);
  });

  test('I2: an equation rebuilt after a delete does not cost a slip for the arrows after it', () => {
    const d = desk('mech-consecutive');
    let e = d.equation('I');
    d.check();
    const s = d.add({ kind: 'solve' });
    d.connect(e, s, 'eq');
    d.solve(s);
    d.check();
    d.connect(s, d.rate, 'sub:[I]');
    d.check();
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);
    d.s = deleteNode(d.s, e);
    e = d.equation('I');
    d.connect(e, s, 'eq');
    d.check();
    expect(d.s.slips).toBe(0);
    d.solve(s);
    d.check();
    expect(d.s.slips).toBe(0);
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);
  });

  test('I2: wrong sources into a gap are still wrong', () => {
    // A Solve showing terms for another species.
    const d = desk('mech-two-intermediates');
    const e1 = d.equation('I1');
    d.check();
    const s1 = d.add({ kind: 'solve' });
    d.connect(e1, s1, 'eq');
    d.check(); // s1 now shows chips
    const w = d.connect(s1, d.rate, 'sub:[I2]')!;
    d.check();
    expect(d.s.messages[w]).toBe('This needs [I2] from its Solve block.');
    expect(d.s.slips).toBe(1);
    // A rate-term block.
    const t = desk('mech-consecutive');
    const tw = t.connect(t.term(0), t.rate, 'sub:[I]')!;
    t.check();
    expect(t.s.messages[tw]).toBe('This needs [I] from its Solve block.');
    expect(t.s.slips).toBe(1);
    // A mass balance into a gap that is not its free species.
    const mm = desk('mech-michaelis-menten');
    const mb = mm.add({ kind: 'mb', coefficients: [1, -1] });
    const mw = mm.connect(mb, mm.rate, 'sub:[ES]')!;
    mm.check();
    expect(mm.s.messages[mw]).toBe('This needs [ES] from its Solve block.');
    expect(mm.s.slips).toBe(1);
  });

  test('I3: rate-law options need the Rate arrows to have been there at the last Check, with no message', () => {
    const d = desk('mech-consecutive');
    const e = d.equation('I');
    d.check();
    const s = d.add({ kind: 'solve' });
    d.connect(e, s, 'eq');
    d.solve(s);
    d.check();
    d.connect(s, d.rate, 'sub:[I]');
    expect(rateReady(d.mech, d.choice, d.s)).toBe(false);
    d.check();
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);
  });

  test('I4: a spare older Solve wired later is the duplicate, not the locked one', () => {
    const d = desk('mech-consecutive');
    const e = d.equation('I');
    d.check();
    const spare = d.add({ kind: 'solve' });
    const s = d.add({ kind: 'solve' });
    d.connect(e, s, 'eq');
    d.solve(s);
    d.check();
    d.connect(s, d.rate, 'sub:[I]');
    d.check();
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);
    d.connect(e, spare, 'eq');
    expect(solveView(d.mech, d.choice, d.s, s, 1).state).toBe('chips');
    expect(solveView(d.mech, d.choice, d.s, spare, 1).state).toBe('duplicate');
    expect(rateReady(d.mech, d.choice, d.s)).toBe(true);
    d.check();
    expect(d.s.slips).toBe(0);
    expect(d.s.locked).toContain(s);
    // With none locked, the first in node order is the one that solves.
    const f = desk('mech-consecutive');
    const fe = f.equation('I');
    f.check();
    const a = f.add({ kind: 'solve' });
    const b = f.add({ kind: 'solve' });
    f.connect(fe, b, 'eq');
    f.connect(fe, a, 'eq');
    expect(solveView(f.mech, f.choice, f.s, a, 1).state).toBe('chips');
    expect(solveView(f.mech, f.choice, f.s, b, 1).state).toBe('duplicate');
  });

  test('I5: a block left wrong costs no new slip when a later Check changes something else', () => {
    const d = desk('mech-consecutive');
    const e = d.add({ kind: 'ss', species: null });
    d.s = setBlock(d.s, e, { kind: 'ss', species: 'I' });
    d.connect(d.term(0), e, 'formed');
    d.connect(d.term(1), e, 'formed'); // wrong
    d.check();
    expect(d.s.slips).toBe(1);
    d.add({ kind: 'solve' }); // something else changes
    d.check();
    expect(d.s.slips).toBe(1);
    // A change to the wrong block itself is new: still wrong, one more slip.
    d.connect(d.term(2), e, 'used');
    d.check();
    expect(d.s.slips).toBe(2);
    // Something newly wrong elsewhere costs one, however many are flagged.
    const mb = desk('mech-michaelis-menten');
    const x = mb.add({ kind: 'mb', coefficients: [1, 1] });
    const y = mb.add({ kind: 'ss', species: 'E' });
    mb.connect(mb.term(0), y, 'formed');
    mb.check();
    expect(mb.s.slips).toBe(1);
    mb.s = setBlock(mb.s, x, { kind: 'mb', coefficients: [-1, 1] });
    mb.check();
    expect(mb.s.slips).toBe(2);
  });

  test('M1: an empty earlier equation block does not claim the target', () => {
    const d = desk('mech-consecutive');
    const empty = d.add({ kind: 'ss', species: null });
    d.s = setBlock(d.s, empty, { kind: 'ss', species: 'I' });
    const e = d.equation('I');
    d.check();
    expect(d.s.locked).toContain(e);
    expect(d.s.messages[e]).toBeUndefined();
    expect(d.s.messages[empty]).toBeUndefined();
  });

  test('M4: after the final pick the canvas is read-only', () => {
    const d = desk('mech-consecutive');
    const e = d.equation('I');
    const s = d.add({ kind: 'solve' });
    d.connect(e, s, 'eq');
    d.connect(d.term(0), s, 'formed');
    const done = pickFinal(d.s, 0);
    const w = done.wires[0]!;
    expect(addNode(done, { kind: 'solve' }, { x: 0, y: 0 })).toBe(done);
    expect(deleteNode(done, e)).toBe(done);
    expect(connect(done, { source: d.term(2), target: e, gap: 'used' })).toBe(done);
    expect(removeWire(done, w.id)).toBe(done);
    expect(setCoef(done, w.id)).toBe(done);
    expect(setBlock(done, e, { kind: 'ss', species: null })).toBe(done);
    expect(place(done, s, 't0')).toBe(done);
    expect(applyCheck(done, checkCanvas(d.mech, d.choice, done, 1))).toBe(done);
    expect(wireEditable(done, w)).toBe(false);
  });
});

describe('equationTex: the equation as the student has wired it', () => {
  const mech = m('mech-consecutive'); // terms: 0 k1[A] (step 1 forward), 1 k-1[I] (backward), 2 k2[I]
  const t = stepTerms(mech).map((x) => x.tex);
  const terms = [0, 1, 2].map((i) => ({ id: `t${i}`, block: { kind: 'term' as const, index: i }, x: 0, y: 0 }));
  const w = (source: string, gap: Gap, coef: 1 | 2 = 1) => ({ id: `w${source}${gap}`, source, target: 'e', gap, coef });
  const node = (block: MechBlock) => [...terms, { id: 'e', block, x: 0, y: 0 }];

  test('steady state: d[I]/dt equals the signed terms, in wiring order, equal to 0', () => {
    const block = { kind: 'ss', species: 'I' } as const;
    const tex = equationTex(mech, { ss: ['I'], pe: [] }, 'e', [w('t0', 'formed'), w('t1', 'used'), w('t2', 'used', 2)], node(block))!;
    expect(tex).toContain('\\mathrm{d}');
    expect(tex).toContain(`= ${t[0]} - ${t[1]} - 2${t[2]} = 0`);
  });
  test('steady state with nothing wired yet still shows the left-hand side', () => {
    const tex = equationTex(mech, { ss: ['I'], pe: [] }, 'e', [], node({ kind: 'ss', species: 'I' }))!;
    expect(tex).toMatch(/= 0$/);
  });
  test('a wrong term is shown as entered, not cancelled out', () => {
    const tex = equationTex(mech, { ss: ['I'], pe: [] }, 'e', [w('t0', 'formed'), w('t0', 'used')], node({ kind: 'ss', species: 'I' }))!;
    expect(tex).toContain(`${t[0]} - ${t[0]}`);
  });
  test('pre-equilibrium: forward terms = backward terms', () => {
    const tex = equationTex(mech, { ss: [], pe: [0] }, 'e', [w('t0', 'forward'), w('t1', 'backward')], node({ kind: 'pe', step: 0 }))!;
    expect(tex).toBe(`${t[0]} = ${t[1]}`);
  });
  test('nothing to show until a species or step is chosen', () => {
    expect(equationTex(mech, { ss: ['I'], pe: [] }, 'e', [], node({ kind: 'ss', species: null }))).toBeNull();
  });
});
