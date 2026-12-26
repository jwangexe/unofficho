// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { useAccount } from '@/features/account/store';
import { PublicSnowSwitch } from '@/features/snow/PublicSnowSwitch';
import { useSnow } from '@/features/snow/store';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.useRealTimers());

function draw(path: string, date: string, signedIn = false) {
  vi.useFakeTimers({ now: new Date(date), toFake: ['Date'] });
  useAccount.setState({ user: signedIn ? ({ id: 'a' } as never) : null });
  useSnow.setState({ on: true, cardClosed: null });
  const host = document.createElement('div');
  act(() => createRoot(host).render(createElement(PublicSnowSwitch, { path })));
  return host;
}

it('lets a signed-out visitor stop the snow after Christmas, and start it again', () => {
  const button = draw('/', '2026-12-28T12:00:00').querySelector('button')!;
  expect(button.textContent).toBe('Turn the snow off');
  expect(button.className).toContain('min-h-11');
  act(() => button.click());
  expect(useSnow.getState().on).toBe(false);
  expect(button.textContent).toBe('Let it snow');
});

it.each([
  ['out of season', '/about', '2026-11-20T12:00:00', false],
  ['signed in, with Settings to use', '/about', '2026-12-28T12:00:00', true],
  ['on the homepage while the card has the switch', '/', '2026-12-20T12:00:00', false],
  ['on the full-height demo', '/demo', '2026-12-28T12:00:00', false],
])('is not there %s', (_, path, date, signedIn) => {
  expect(draw(path, date, signedIn).querySelector('button')).toBeNull();
});
