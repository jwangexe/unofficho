import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '@/i18n';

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

  // Only when the sheet opens: focus the close button (or the sheet, if it has none) and listen for Escape.
  useEffect(() => {
    if (!open) return;
    (closeRef.current ?? panelRef.current)?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
