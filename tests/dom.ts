/** For tests with `@vitest-environment jsdom`: draw a component on a page and use it. */
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;

export function draw(node: ReactNode) {
  if (!root) {
    const box = document.createElement('div');
    document.body.append(box);
    root = createRoot(box);
  }
  act(() => root!.render(node));
}

export function clear() {
  act(() => root?.unmount());
  root = null;
  document.body.replaceChildren();
}

/** The first element matching `selector` that is named, or reads, `name`. */
export function find<E extends HTMLElement = HTMLElement>(selector: string, name?: string): E {
  const all = [...document.querySelectorAll<E>(selector)];
  const found = all.find((e) => name === undefined || (e.getAttribute('aria-label') ?? e.textContent!.trim()) === name);
  if (!found)
    throw new Error(`No ${selector} "${name}" among: ${all.map((e) => e.getAttribute('aria-label') ?? e.textContent).join(' | ')}`);
  return found;
}

export const click = (e: HTMLElement) => act(() => e.click());

export const type = (e: HTMLInputElement, text: string) =>
  act(() => {
    // React listens to the browser's own setter.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, text);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });

export function press(key: string, on: Element = document.activeElement ?? document.body, init: KeyboardEventInit = {}) {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  act(() => void on.dispatchEvent(e));
  return e;
}
