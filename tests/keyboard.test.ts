// @vitest-environment jsdom
/** Sheets hold and return the focus, Escape closes one at a time, and the arrow keys read a long card to its end. */
import { createElement as h, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Feed } from '@/ui/Feed';
import { Sheet } from '@/ui/Sheet';
import { clear, click, draw, find, press } from './dom';

// jsdom lays nothing out: every element counts as drawn unless a test says otherwise.
beforeEach(() => {
  HTMLElement.prototype.getClientRects = function () {
    return (this.hidden ? [] : [{}]) as unknown as DOMRectList;
  };
});
afterEach(clear);

function Two() {
  const [open, setOpen] = useState(0);
  return h(
    'div',
    null,
    h('button', { onClick: () => setOpen(1) }, 'Open'),
    h(
      Sheet,
      { open: open >= 1, onClose: () => setOpen(0), title: 'First', children: null },
      h('button', { onClick: () => setOpen(2) }, 'More'),
      h('button', { hidden: true }, 'Unseen'),
    ),
    h(Sheet, { open: open >= 2, onClose: () => setOpen(1), title: 'Second', children: null }, 'Text'),
  );
}
const titles = () => [...document.querySelectorAll('[role="dialog"] .font-semibold')].map((x) => x.textContent);

describe('Sheet', () => {
  const start = () => {
    draw(h(Two));
    find('button', 'Open').focus();
    click(find('button', 'Open'));
  };

  it('keeps Tab inside, both ways', () => {
    start();
    const close = document.activeElement!;
    expect(close.getAttribute('aria-label')).toBe('Close');
    expect(press('Tab', close, { shiftKey: true }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(find('button', 'More'));
    press('Tab');
    expect(document.activeElement).toBe(close);
    // Between the two, the browser moves the focus itself.
    expect(press('Tab', close).defaultPrevented).toBe(false);
    // Focus lost to the page behind comes back.
    find('button', 'Open').focus();
    press('Tab');
    expect(document.activeElement).toBe(close);
  });

  it('gives the focus back to what opened it', () => {
    start();
    press('Escape');
    expect(titles()).toEqual([]);
    expect(document.activeElement).toBe(find('button', 'Open'));
  });

  it('Escape closes only the one on top', () => {
    start();
    find('button', 'More').focus();
    click(find('button', 'More'));
    expect(titles()).toEqual(['First', 'Second']);
    expect(press('Escape').defaultPrevented).toBe(true);
    expect(titles()).toEqual(['First']);
    expect(document.activeElement).toBe(find('button', 'More'));
    press('Escape');
    expect(titles()).toEqual([]);
  });

  it('one that must be answered stays, and so does what is under it', () => {
    const onClose = vi.fn();
    draw(
      h(
        'div',
        null,
        h(Sheet, { open: true, onClose, title: 'Under', children: null }, 'x'),
        h(Sheet, { open: true, title: 'Answer me', children: null }, 'y'),
      ),
    );
    press('Escape');
    expect(onClose).not.toHaveBeenCalled();
    expect(titles()).toHaveLength(2);
  });
});

describe('Feed: keys on a card taller than the screen', () => {
  const size = (e: Element, client: number, scroll: number) => {
    Object.defineProperty(e, 'clientHeight', { value: client, configurable: true });
    Object.defineProperty(e, 'scrollHeight', { value: scroll, configurable: true });
  };
  let to: ReturnType<typeof vi.fn>;
  let by: ReturnType<typeof vi.fn>;
  const setUp = (locked = false) => {
    draw(
      h(Feed<string>, {
        items: ['a', 'b', 'c'],
        getKey: (x: string) => x,
        locked,
        render: (x: string) =>
          h(
            'div',
            { id: x, style: { overflowY: 'auto' } },
            h('div', { id: `${x}-guide`, tabIndex: 0, style: { overflowY: 'auto' } }),
            h('button', null, x),
          ),
      }),
    );
    for (const s of document.querySelectorAll('section')) {
      size(s, 600, 600);
      Object.defineProperty(s, 'clientWidth', { value: 375, configurable: true });
    }
    const card = document.getElementById('a')!;
    size(card, 500, 900);
    Object.defineProperty(card, 'clientWidth', { value: 375, configurable: true });
    size(document.getElementById('a-guide')!, 100, 300);
    return card;
  };
  beforeEach(() => {
    to = vi.fn();
    by = vi.fn();
    HTMLElement.prototype.scrollTo = to as unknown as typeof HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollBy = by as unknown as typeof HTMLElement.prototype.scrollBy;
  });

  it('scrolls it to its end first, then moves on', () => {
    const card = setUp();
    press('ArrowDown', document.body);
    expect(by.mock.contexts[0]).toBe(card);
    expect(by.mock.lastCall![0].top).toBeGreaterThan(0);
    expect(to).not.toHaveBeenCalled();
    card.scrollTop = 400;
    // Still held down from scrolling: stop at the end.
    press('ArrowDown', document.body, { repeat: true });
    expect(to).not.toHaveBeenCalled();
    press('ArrowDown', document.body);
    expect(to).toHaveBeenCalledOnce();
  });

  it('leaves the scrolling to the browser when the focus is in something that scrolls, such as Rad’s guide', () => {
    setUp();
    const guide = document.getElementById('a-guide')!;
    expect(press('ArrowDown', guide).defaultPrevented).toBe(false);
    expect(by).not.toHaveBeenCalled();
    expect(to).not.toHaveBeenCalled();
  });

  it('J and K still change card at once, and a card that fits moves on as before', () => {
    const card = setUp();
    press('j', document.body);
    expect(to).toHaveBeenCalledOnce();
    size(card, 500, 500);
    press('ArrowDown', document.body);
    expect(to).toHaveBeenCalledTimes(2);
    expect(by).not.toHaveBeenCalled();
  });

  it('with an operation open the card scrolls but does not change', () => {
    const card = setUp(true);
    press('PageDown', document.body);
    expect(by).toHaveBeenCalledOnce();
    card.scrollTop = 400;
    press('PageDown', document.body);
    expect(to).not.toHaveBeenCalled();
  });
});
