import { useState } from 'react';
import { tr } from '@/i18n';
import { christmas } from './season';
import { SnowControls } from './SnowControls';
import { useSnow } from './store';

/** On the homepage in Christmas week: Ho Ho Ho, in holmium. */
export function ChristmasCard() {
  const { on, set, cardClosed, closeCard } = useSnow();
  const [open, setOpen] = useState(false);
  // Never in the pre-rendered homepage, which would keep it until the next build.
  if (typeof document === 'undefined' || !christmas() || cardClosed === String(new Date().getFullYear())) return null;
  return (
    <section aria-label={tr('Christmas message')} className="relative mb-6 overflow-hidden rounded-2xl border border-border bg-surface">
      {/* The same greens and reds in both themes. */}
      <div className="flex flex-col items-center gap-4 bg-[#14573a] px-4 pt-7 pb-6 text-center text-white sm:flex-row sm:justify-center sm:gap-8 sm:py-9 sm:text-left">
        <div role="img" aria-label={tr('Ho ho ho, spelt with three holmium tiles')} className="flex shrink-0 gap-2">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden
              className={`grid h-22 w-18 max-[359px]:w-15 place-items-center content-center rounded-lg leading-none shadow-lg ${['-rotate-6 bg-[#b32626] text-white', '-translate-y-1.5 bg-white text-[#14573a]', 'rotate-6 bg-[#b32626] text-white'][i]}`}
            >
              <span className="text-xs">67</span>
              <span className="my-1 font-display text-4xl font-semibold max-[359px]:text-3xl">Ho</span>
              <span className="text-[11px]">Holmium</span>
            </span>
          ))}
        </div>
        <div className="min-w-0">
          <p className="font-display text-4xl leading-tight font-semibold sm:text-5xl">{tr('Merry Christmas!')}</p>
          <p className="mt-1.5 text-base text-balance">{tr('Take a break. The questions will still be here after the holidays.')}</p>
        </div>
      </div>
      <div className="px-4 py-1">
        <div className="flex flex-wrap items-center justify-center gap-x-4 text-sm text-muted">
          {on && <p className="text-center">{tr('Brush the snow about with your cursor or finger.')}</p>}
          <button type="button" onClick={() => set(!on)} className="min-h-11 font-medium text-accent underline underline-offset-4">
            {on ? tr('Turn the snow off') : tr('Let it snow')}
          </button>
          {on && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="min-h-11 font-medium text-accent underline underline-offset-4"
            >
              {tr('Snow settings')}
            </button>
          )}
        </div>
        {on && open && <SnowControls />}
      </div>
      <button
        type="button"
        onClick={closeCard}
        aria-label={tr('Close the Christmas message')}
        className="absolute top-0.5 right-0.5 grid size-11 place-items-center text-white"
      >
        ✕
      </button>
    </section>
  );
}
