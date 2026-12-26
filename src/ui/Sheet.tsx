import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '@/i18n';

/** The open sheets, the one on top last. */
const stack: symbol[] = [];

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
/** What Tab reaches in a sheet, in order. */
const tabStops = (panel: HTMLElement) =>
  [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (e) => e.tabIndex >= 0 && !e.matches(':disabled') && e.getClientRects().length > 0,
  );

/** Keep Tab in the sheet: from its last control to its first, and back in if the focus has got out. */
function holdTab(e: KeyboardEvent, panel: HTMLElement) {
  const stops = tabStops(panel);
  const at = document.activeElement;
  const [first, last] = [stops[0] ?? panel, stops.at(-1) ?? panel];
  const inside = at !== panel && panel.contains(at);
  const to = !inside ? (e.shiftKey ? last : first) : e.shiftKey && at === first ? last : !e.shiftKey && at === last ? first : null;
  if (!to) return;
  e.preventDefault();
  to.focus();
}

/**
 * Bottom sheet: thumb-reachable panel over the current screen. Portalled to <body> so it can
 * be opened from inline content (e.g. a link inside a paragraph) without invalid nesting.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  /** Leave out for a question that has to be answered: the sheet then has no close button, and Escape does nothing. */
  onClose?: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** On a wide screen, use the width (up to 64 rem) rather than a phone-width column. */
  wide?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Latest onClose, so callers can pass a new function each render without re-running the
  // effect below (which would steal focus from a text field on every keystroke).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Only when the sheet opens: focus the close button (or the sheet, if it has none), and listen for Escape and Tab. When it
  // closes, the focus goes back to what opened it.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current!;
    const opener = document.activeElement;
    const me = Symbol();
    stack.push(me);
    (closeRef.current ?? panel).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || stack.at(-1) !== me) return;
      if (e.key === 'Tab') holdTab(e, panel);
      if (e.key !== 'Escape') return;
      // Used up here, so that it does not also close the sheet below or leave full screen.
      e.preventDefault();
      onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(me), 1);
      // Unless something else has taken it since.
      const at = document.activeElement;
      const lost = !at || at === document.body || panel.contains(at);
      if (lost && opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-40 flex flex-col justify-end" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      {onClose ? (
        <button type="button" aria-label={tr('Close')} tabIndex={-1} className="absolute inset-0 bg-black/50" onClick={onClose} />
      ) : (
        <div className="absolute inset-0 bg-black/50" />
      )}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`animate-sheet-up relative mx-auto flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-2xl bg-surface shadow-2xl outline-none ${wide ? 'lg:max-w-5xl' : ''}`}
      >
        <div className="flex min-h-15 items-center justify-between border-b border-border px-4 py-2">
          <div id={titleId} className="min-w-0 font-semibold">
            {title}
          </div>
          {onClose && (
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="grid size-11 place-items-center text-muted"
              aria-label={tr('Close')}
            >
              ✕
            </button>
          )}
        </div>
        <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain px-4 py-3">{children}</div>
        {footer && <div className="border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
