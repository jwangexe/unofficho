// @vitest-environment jsdom
import { act, createElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { MECHANISMS } from '@/data/mechanisms';
import { useCalcView } from '@/features/calc/view';
import { answer } from '@/features/answer';
import { canvasSupported } from '@/features/mechanisms/canvas/model';
import { MechanismCard } from '@/features/mechanisms/MechanismCard';

vi.mock('@/features/answer', () => ({ answer: vi.fn() }));
vi.mock('@/features/reagents/ReagentHeader', () => ({ CardTop: ({ extra }: { extra: ReactNode }) => extra }));
vi.mock('@/features/book/QuickChecks', () => ({ RichText: ({ children }: { children: string }) => children }));
vi.mock('@/features/calc/flow/Workspace', () => ({ Workspace: (p: { canvas: ReactNode; rest: ReactNode }) => [p.canvas, p.rest] }));
vi.mock('@/features/mechanisms/MechanismScheme', () => ({ MechanismScheme: () => null }));
vi.mock('@/features/mechanisms/MechanismExplorer', () => ({ MechanismExplorer: () => null }));
/** Each stands for a finished derivation: one button. */
const finish = (name: string) => (p: { onFinish: (score: number, meta: object) => void }) =>
  createElement('button', { type: 'button', onClick: () => p.onFinish(1, {}) }, name);
vi.mock('@/features/mechanisms/canvas/MechanismCanvas', () => ({ MechanismCanvas: (p: never) => finish('canvas')(p) }));
vi.mock('@/features/mechanisms/MechanismDerive', () => ({ MechanismDerive: (p: never) => finish('steps')(p) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mech = MECHANISMS.find((m) => canvasSupported(m, m.challenges[0]!))!;
/** A few words of the explanation, outside any maths. */
const words = mech.explanation.split('$')[0]!.slice(0, 30);

it.each([
  ['blocks', 'canvas', 'steps'],
  ['chips', 'steps', 'canvas'],
] as const)('records a mechanism once, derived first in the %s view', (view, first, second) => {
  vi.mocked(answer).mockClear();
  useCalcView.getState().setView(view);
  const host = document.createElement('div');
  const root = createRoot(host);
  act(() => root.render(createElement(MechanismCard, { item: { key: view, mech, challenge: 0, seed: 1 }, onNext: () => {} })));
  const press = (name: string) => act(() => [...host.querySelectorAll('button')].find((b) => b.textContent === name)!.click());
  press(first);
  if (view === 'blocks') expect(host.textContent).toContain(words);
  press('Blocks');
  press(second);
  expect(answer).toHaveBeenCalledTimes(1);
  act(() => root.unmount());
});
