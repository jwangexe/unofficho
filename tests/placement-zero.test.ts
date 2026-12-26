// @vitest-environment jsdom
/** A placement quiz with nothing right must not say a level was answered correctly. */
import { createElement } from 'react';
import { afterEach, expect, it } from 'vitest';
import { LevelPicker } from '@/features/level/LevelPicker';
import { clear, click, draw, find } from './dom';

afterEach(clear);

it('says nothing was answered correctly when nothing was', () => {
  draw(createElement(LevelPicker));
  click(find('button', 'Not sure? Take a 6-question placement quiz'));
  for (let i = 0; i < 6; i++) {
    click(find('button', 'I don’t know'));
    click(find('button', i === 5 ? 'See my level' : 'Next'));
  }
  const text = document.body.textContent!;
  expect(text).toContain('0 of 6 right');
  expect(text).not.toContain('hardest level you answered correctly');
  expect(text).toContain('None were right, so this is the first level.');
});
