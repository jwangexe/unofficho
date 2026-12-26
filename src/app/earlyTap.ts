/**
 * A pre-rendered page shows its buttons before the app can answer them, so on a slow phone a tap can come too soon and be
 * lost. The script in index.html remembers the last one; this presses the same button once the app has drawn it. Links
 * need none of this: they work without the app.
 *
 * The page arrives in English, so in another language the button's name is not the one remembered. It is found there by
 * what does not change: its classes, and which of the buttons with those classes it was.
 */
export interface EarlyTap {
  /** The button's name, and which of the buttons with that name it was. */
  name: string;
  nth: number;
  /** Its classes, which of the buttons with those classes it was, and how many there were. */
  cls: string;
  at: number;
  of: number;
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
  const english = document.documentElement.lang.startsWith('en');
  const path = location.pathname;
  const tryNow = () => {
    if (location.pathname !== path) return stop();
    if (before.some((n) => n.isConnected)) return;
    // Something has opened over the page, such as the level picker.
    if (document.querySelector('[role="dialog"], dialog[open]')) return stop();
    const buttons = [...root.querySelectorAll('button')];
    let button: HTMLButtonElement | undefined;
    if (english) button = buttons.filter((b) => nameOf(b) === tap.name)[tap.nth];
    else {
      const alike = buttons.filter((b) => b.className === tap.cls);
      // A different number of them means this is not the same set of buttons: press nothing rather than the wrong one.
      if (alike.length === tap.of) button = alike[tap.at];
    }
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
