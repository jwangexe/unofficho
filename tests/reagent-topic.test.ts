// @vitest-environment jsdom
/** A reagent's topic ("Organic · reduction") names its role, so it waits for the answer. */
import { createElement } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { reagents } from '@/data';
import { ROLE_LABELS } from '@/data/schemas';
import { ClassifyCard, FastCard } from '@/features/reagents/ClassifyCard';
import { topicLabel } from '@/features/reagents/ReagentHeader';
import { clear, click, draw, find } from './dom';

vi.mock('@/features/answer', () => ({ answer: vi.fn(async () => {}) }));
afterEach(clear);

const r = reagents.find((x) => x.topic.includes('reduction'))!;
const text = () => document.querySelector('header')!.textContent;

it('shows the topic on a Classify card only after Check', () => {
  draw(createElement(ClassifyCard, { cardKey: 'topic-classify', r, onNext: () => {} }));
  expect(text()).not.toContain(topicLabel(r.topic));
  click(find('button', ROLE_LABELS[r.primaryRole]));
  click(find('button', 'Check'));
  expect(text()).toContain(topicLabel(r.topic));
});

it('shows the topic on a Fast card only after a pick', () => {
  draw(createElement(FastCard, { cardKey: 'topic-fast', r, onNext: () => {} }));
  expect(text()).not.toContain(topicLabel(r.topic));
  click(find('button', ROLE_LABELS[r.primaryRole]));
  expect(text()).toContain(topicLabel(r.topic));
});
