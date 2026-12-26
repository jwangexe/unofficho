// @vitest-environment jsdom
/** A label and its value are two words to a screen reader and on the clipboard, not one. */
import { createElement } from 'react';
import { afterEach, expect, it } from 'vitest';
import { reagents } from '@/data';
import { ROLE_LABELS } from '@/data/schemas';
import { ReagentExplanation } from '@/features/reagents/Explanation';
import { clear, draw } from './dom';

afterEach(clear);

it('puts a space between each label and what follows it', () => {
  const r = reagents.find((x) => x.strength?.pKa !== undefined && x.context)!;
  draw(createElement(ReagentExplanation, { r }));
  const text = document.body.textContent!;
  expect(text).toContain(`Roles: ${ROLE_LABELS[r.roles[0]!]}`);
  expect(text).toContain('Strength: pKₐ');
  expect(text).toContain(`Depends on conditions. ${r.context}`);
});
