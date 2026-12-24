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
    <section aria-label={tr('Christmas message')} className="relative mb-6 rounded-2xl border border-border bg-surface p-4 pr-12 pb-1">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div role="img" aria-label={tr('Ho ho ho, spelt with three holmium tiles')} className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden
              className={`grid h-14 w-12 place-items-center content-center rounded-md leading-none text-white ${i === 1 ? 'bg-[#1d6b3a]' : 'bg-[#a92727]'}`}
            >
              <span className="text-[10px]">67</span>
              <span className="font-display text-xl font-semibold">Ho</span>
              <span className="mt-0.5 text-[8px]">Holmium</span>
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-display text-lg leading-snug font-semibold">{tr('Merry Christmas!')}</p>
          <p className="text-sm text-muted">{tr('Take a break. The questions will still be here after the holidays.')}</p>
        </div>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted">
        {on && <p>{tr('Brush the snow about with your cursor or finger.')}</p>}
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
      <button
        type="button"
        onClick={closeCard}
        aria-label={tr('Close the Christmas message')}
        className="absolute top-0.5 right-0.5 grid size-11 place-items-center text-muted"
      >
        ✕
      </button>
    </section>
  );
}
