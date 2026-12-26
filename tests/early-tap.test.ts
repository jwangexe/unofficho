// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { replayEarlyTap } from '@/app/earlyTap';

/** The script in index.html that remembers the tap, run as the browser would. */
const script = [...readFileSync('index.html', 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map((m) => m[1]!)
  .find((s) => s.includes('takeEarlyTap'))!;

/** Tap the pre-rendered button, draw the app's buttons in its place, and say which of them got pressed. */
async function replay(lang: string, before: string, tapped: number, after: string) {
  document.documentElement.lang = 'en-GB';
  document.body.innerHTML = `<div id="root">${before}</div>`;
  const root = document.getElementById('root')!;
  new Function(script)();
  root.querySelectorAll('button')[tapped]!.click();
  // src/main.tsx sets the language before the app draws.
  document.documentElement.lang = lang;
  replayEarlyTap(root);
  const app = document.createElement('div');
  app.innerHTML = after;
  const pressed = vi.fn();
  app.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => pressed(i)));
  root.replaceChildren(app);
  await new Promise((r) => setTimeout(r));
  return pressed.mock.calls.map(([i]) => i);
}

afterEach(() => {
  // Ends any replay still waiting.
  dispatchEvent(new Event('keydown'));
});

const page = (a: string, b: string, c: string) =>
  `<button class="icon">${a}</button><button class="check">${b}</button><button class="check">${c}</button>`;
const english = page('Flag', 'Show answer', 'Show answer');
const french = page('Signaler', 'Voir la réponse', 'Voir la réponse');

it('presses the same button in English', async () => {
  expect(await replay('en-GB', english, 2, english)).toEqual([2]);
});

it('presses the same button when the app draws it in another language', async () => {
  expect(await replay('fr', english, 2, french)).toEqual([2]);
  expect(await replay('zh-Hans', english, 0, french)).toEqual([0]);
});

it('presses nothing when the translated page has other buttons of that kind', async () => {
  expect(await replay('fr', english, 2, '<button class="check">Voir la réponse</button>')).toEqual([]);
});
