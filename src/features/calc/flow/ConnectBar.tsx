import type { ReactNode } from 'react';
import { tr } from '@/i18n';

export interface Choice {
  key: string;
  label: ReactNode;
  onPick: () => void;
}

/**
 * What is selected on the canvas, what to tap next, and the choices as full-size buttons when the blocks are too small to
 * choose on. Along the bottom, over the zoom buttons on a phone and beside them on a laptop, so it covers no block.
 */
export function ConnectBar({ text, choices, onCancel }: { text: string; choices: readonly Choice[]; onCancel: () => void }) {
  return (
    <div
      role="group"
      aria-label={tr('Connect')}
      data-connect-bar
      className="absolute inset-x-1.5 bottom-1.5 z-10 flex items-center gap-1 rounded-xl border-2 border-accent bg-surface py-0.5 pl-3 shadow-sm lg:right-36 lg:bottom-3.5 lg:left-72"
    >
      <div className="min-w-0 flex-1">
        <p className={choices.length > 0 ? 'truncate text-xs text-muted' : 'text-sm'}>{text}</p>
        {choices.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {choices.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={c.onPick}
                className="flex min-h-11 min-w-11 shrink-0 items-center gap-1.5 rounded-lg bg-surface-2 px-3 text-sm whitespace-nowrap"
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <button type="button" onClick={onCancel} aria-label={tr('Cancel')} className="grid size-11 shrink-0 place-items-center text-muted">
        ✕
      </button>
    </div>
  );
}
