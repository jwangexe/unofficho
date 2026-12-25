/**
 * A pre-rendered page shows its buttons before the app can answer them, so on a slow phone a tap can come too soon and be
 * lost. The script in index.html remembers the last one; this presses the same button once the app has drawn it. Links
 * need none of this: they work without the app.
 */
export interface EarlyTap {
  /** The button's name, and which of the buttons with that name it was. */
  name: string;
  nth: number;
}

declare global {
  interface Window {
    /** Set by index.html: the last button tapped, until this is called. Calling it stops the listening. */
    takeEarlyTap?: () => EarlyTap | null;
  }
}

const WAIT = 5000;
/** Must read a button the way index.html does. */
const nameOf = (b: Element) => (b.getAttribute('aria-label') || b.textContent || '').trim();

/** Call as the app starts to draw. Gives up once the student does something else, or after a few seconds. */
export function replayEarlyTap(root: HTMLElement) {
  const tap = window.takeEarlyTap?.();
  if (!tap) return;
  // The page as it arrived stays until React replaces it: its buttons still do nothing.
  const before = [...root.children];
  const path = location.pathname;
  const tryNow = () => {
    if (location.pathname !== path) return stop();
    if (before.some((n) => n.isConnected)) return;
    // Something has opened over the page, such as the level picker.
    if (document.querySelector('[role="dialog"], dialog[open]')) return stop();
    const button = [...root.querySelectorAll('button')].filter((b) => nameOf(b) === tap.name)[tap.nth];
    if (!button) return;
    stop();
    button.click();
  };
  const seen = new MutationObserver(tryNow);
  const timer = setTimeout(stop, WAIT);
  function stop() {
    seen.disconnect();
    clearTimeout(timer);
    for (const e of ['pointerdown', 'keydown']) removeEventListener(e, stop, true);
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, stop, true);
  seen.observe(root, { childList: true, subtree: true });
}
