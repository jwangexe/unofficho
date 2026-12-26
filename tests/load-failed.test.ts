// @vitest-environment jsdom
/** A page whose download fails says so inside the app, and the rest of the app still works. */
import { createElement as h, lazy, Suspense, act } from 'react';
import { Link, MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PageBoundary } from '@/app/LoadFailed';
import { clear, click, draw, find } from './dom';

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => {
  clear();
  vi.restoreAllMocks();
});

it('keeps the app’s bars, offers Reload, and lets the student go elsewhere', async () => {
  const Broken = lazy(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));
  const layout = h('div', null, h('header', null, h(Link, { to: '/fine' }, 'Fine')), h(Suspense, { fallback: null }, h(Outlet)));
  draw(
    h(
      MemoryRouter,
      { initialEntries: ['/broken'] },
      h(
        Routes,
        null,
        h(
          Route,
          { element: layout },
          h(
            Route,
            { element: h(PageBoundary, null, h(Outlet)) },
            h(Route, { path: 'broken', element: h(Broken) }),
            h(Route, { path: 'fine', element: h('p', null, 'All well') }),
          ),
        ),
      ),
    ),
  );
  await act(async () => {});
  expect(document.querySelector('h1')!.textContent).toBe('This page did not load');
  expect(find('button', 'Reload')).toBeTruthy();
  click(find('a', 'Fine'));
  expect(document.querySelector('h1')).toBeNull();
  expect(document.body.textContent).toContain('All well');
});
