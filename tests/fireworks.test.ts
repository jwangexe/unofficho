// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FireworksSwitch } from '@/features/fireworks/FireworksSwitch';
import { NewYearBanner } from '@/features/fireworks/NewYearBanner';
import { fireworksAt, newYear } from '@/features/fireworks/season';
import { MAX_BURSTS, newShow, stepShow, type Show } from '@/features/fireworks/show';
import { useFireworks } from '@/features/fireworks/store';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.useRealTimers());

describe('when and where', () => {
  it.each([
    ['2026-12-30T23:59:59', false],
    ['2026-12-31T00:00:00', true],
    ['2027-01-01T12:00:00', true],
    ['2027-01-02T23:59:59', true],
    ['2027-01-03T00:00:00', false],
    ['2027-07-01T12:00:00', false],
    ['2027-12-01T12:00:00', false],
    ['2027-12-31T12:00:00', true],
  ])('at %s by the local clock: %s', (date, shown) => {
    expect(newYear(new Date(date))).toBe(shown);
  });

  it('is only on the homepage', () => {
    const day = new Date('2027-01-01T12:00:00');
    expect(fireworksAt('/', day)).toBe(true);
    for (const path of ['/about', '/calc', '/learn', '/book', '/demo', '/settings', '/nowhere']) expect(fireworksAt(path, day)).toBe(false);
    expect(fireworksAt('/', new Date('2027-01-10T12:00:00'))).toBe(false);
  });
});

describe('the switch', () => {
  const draw = (path: string, date: string) => {
    vi.useFakeTimers({ now: new Date(date), toFake: ['Date'] });
    useFireworks.setState({ on: true });
    const host = document.createElement('div');
    act(() => createRoot(host).render(createElement(FireworksSwitch, { path })));
    return host.querySelector('button');
  };

  it('stops the fireworks, remembers it, and starts them again', () => {
    const button = draw('/', '2026-12-31T12:00:00')!;
    expect(button.textContent).toBe('Turn the fireworks off');
    act(() => button.click());
    expect(useFireworks.getState().on).toBe(false);
    expect(localStorage.getItem('unofficho.fireworks')).toBe('0');
    expect(button.textContent).toBe('Set off fireworks');
    act(() => button.click());
    expect(useFireworks.getState().on).toBe(true);
  });

  it('is there only when there could be fireworks', () => {
    expect(draw('/about', '2026-12-31T12:00:00')).toBeNull();
    expect(draw('/', '2026-12-29T12:00:00')).toBeNull();
  });
});

describe('the banner', () => {
  const draw = (date: string) => {
    vi.useFakeTimers({ now: new Date(date), toFake: ['Date'] });
    const host = document.createElement('div');
    act(() => createRoot(host).render(createElement(NewYearBanner)));
    return host;
  };

  it('wishes a happy new year on the days of the fireworks, even with them off', () => {
    useFireworks.setState({ on: false, bannerClosed: null });
    expect(draw('2026-12-30T12:00:00').textContent).toBe('');
    expect(draw('2026-12-31T12:00:00').textContent).toContain('Happy New Year!');
    expect(draw('2027-01-02T12:00:00').textContent).toContain('Happy New Year!');
    expect(draw('2027-01-03T12:00:00').textContent).toBe('');
  });

  it('once closed on New Year’s Eve stays closed on New Year’s Day, and is back a year later', () => {
    useFireworks.setState({ bannerClosed: null });
    const host = draw('2026-12-31T12:00:00');
    act(() => host.querySelector('button')!.click());
    expect(host.textContent).toBe('');
    expect(localStorage.getItem('unofficho.newYearBanner')).toBe('2027');
    expect(draw('2027-01-01T12:00:00').textContent).toBe('');
    expect(draw('2027-12-31T12:00:00').textContent).toContain('Happy New Year!');
  });
});

describe('a page left open past midnight', () => {
  const open = (date: string) => {
    vi.useFakeTimers({ now: new Date(date), toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    useFireworks.setState({ on: true, bannerClosed: null });
    const host = document.createElement('div');
    act(() => createRoot(host).render([createElement(NewYearBanner, { key: 1 }), createElement(FireworksSwitch, { key: 2, path: '/' })]));
    return host;
  };

  it('gains the banner and the switch on New Year’s Eve, and loses them on 3 January', () => {
    const host = open('2026-12-30T23:59:00');
    expect(host.textContent).toBe('');
    act(() => void vi.advanceTimersByTime(61_000));
    expect(host.textContent).toContain('Happy New Year!');
    expect(host.textContent).toContain('Turn the fireworks off');
    act(() => void vi.advanceTimersByTime(3 * 86_400_000));
    expect(host.textContent).toBe('');
  });

  it('catches up when it is next seen, if the device slept through midnight', () => {
    const host = open('2026-12-30T22:00:00');
    vi.setSystemTime(new Date('2026-12-31T09:00:00'));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(host.textContent).toContain('Happy New Year!');
  });
});

describe('starting state', () => {
  const start = async (reduced: boolean) => {
    vi.resetModules();
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
    const { useFireworks: fresh } = await import('@/features/fireworks/store');
    vi.unstubAllGlobals();
    return fresh.getState().on;
  };

  it('is on, but off for a device that asks for less motion, until the visitor chooses', async () => {
    localStorage.clear();
    expect(await start(false)).toBe(true);
    expect(await start(true)).toBe(false);
    localStorage.setItem('unofficho.fireworks', '1');
    expect(await start(true)).toBe(true);
    localStorage.setItem('unofficho.fireworks', '0');
    expect(await start(false)).toBe(false);
  });
});

describe('the show', () => {
  const W = 375;
  const H = 700;
  const run = (seconds: number, each: (show: Show) => void) => {
    const show = newShow();
    for (let t = 0; t < seconds; t += 1 / 60) {
      stepShow(show, W, H, 1 / 60);
      each(show);
    }
  };

  it('bursts at the top of the screen, round Rad and above the small print, inside its sides', () => {
    const seen = new Set<object>();
    run(30, (show) => {
      for (const b of show.bursts) {
        if (seen.has(b)) continue;
        seen.add(b);
        expect(b.x).toBeGreaterThan(0);
        expect(b.x).toBeLessThan(W);
        // Clear of the banner's top.
        expect(b.y).toBeGreaterThan(H * 0.18);
        expect(b.y).toBeLessThan(H * 0.43);
      }
    });
    expect(seen.size).toBeGreaterThan(10);
  });

  it('never flashes more than three times in a second', () => {
    const at: number[] = [];
    const seen = new Set<object>();
    let t = 0;
    run(60, (show) => {
      t += 1 / 60;
      for (const b of show.bursts) if (!seen.has(b)) (seen.add(b), at.push(t));
    });
    for (let i = 3; i < at.length; i++) expect(at[i]! - at[i - 3]!).toBeGreaterThan(1);
  });

  it('stays small enough for a phone, and old bursts go', () => {
    let first: object | undefined;
    let last: Show | undefined;
    run(30, (show) => {
      first ??= show.bursts[0];
      last = show;
      expect(show.bursts.length).toBeLessThanOrEqual(MAX_BURSTS);
    });
    expect(first).toBeDefined();
    expect(last!.bursts).not.toContain(first);
  });
});
