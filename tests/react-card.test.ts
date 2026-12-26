// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { reactItems } from '@/data';
import { answer } from '@/features/answer';
import { ReactCard } from '@/features/reagents/ReactCard';

vi.mock('@/features/answer', () => ({ answer: vi.fn() }));
vi.mock('@/features/reagents/ReagentHeader', () => ({ CardTop: () => null }));
vi.mock('@/ui/Structure', () => ({ Structure: () => null }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => vi.mocked(answer).mockClear());

function draw(cardKey: string, item: (typeof reactItems)[number]) {
  const host = document.createElement('div');
  const root = createRoot(host);
  act(() => root.render(createElement(ReactCard, { cardKey, item, onNext: () => {} })));
  const buttons = () => [...host.querySelectorAll('button')];
  const named = (name: string) => buttons().find((b) => b.textContent === name)!;
  const groups = buttons()
    .filter((b) => b.hasAttribute('aria-pressed'))
    .map((b) => b.textContent!);
  // A card seen before is still as it was left.
  if (named('Check groups')) {
    for (const g of item.groups.filter((g) => g.reacts)) act(() => named(g.name).click());
    act(() => named('Check groups').click());
  }
  const products = () => [...host.querySelectorAll('li button')] as HTMLButtonElement[];
  return { root, products, groups };
}

it('shows the right product and the reacting group in different places on different cards', () => {
  const productAt = new Set<number>();
  const groupAt = new Set<number>();
  for (const item of reactItems) {
    for (let n = 0; n < 4; n++) {
      const card = draw(`react:${item.id}#${n}`, item);
      const labels = card.products().map((b) => b.getAttribute('aria-label'));
      productAt.add(labels.indexOf(item.products.find((p) => p.correct)!.label));
      groupAt.add(card.groups.indexOf(item.groups.find((g) => g.reacts)!.name));
      act(() => card.root.unmount());
      // The same card drawn again, after scrolling away and back, keeps its order.
      const again = draw(`react:${item.id}#${n}`, item);
      expect(again.products().map((b) => b.getAttribute('aria-label'))).toEqual(labels);
      act(() => again.root.unmount());
    }
  }
  expect(productAt.size).toBeGreaterThan(2);
  expect(groupAt.size).toBeGreaterThan(1);
});

it('scores a tap by which product it is, not where it is', () => {
  const item = reactItems[0]!;
  const right = item.products.findIndex((p) => p.correct);
  for (let n = 0; n < 6; n++) {
    const card = draw(`score#${n}`, item);
    act(() =>
      card
        .products()
        .find((b) => b.getAttribute('aria-label') === item.products[right]!.label)!
        .click(),
    );
    expect(vi.mocked(answer).mock.lastCall![0]).toMatchObject({ score: 1, meta: { product: right } });
    act(() => card.root.unmount());
  }
});
