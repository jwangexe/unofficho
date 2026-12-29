import { tr } from '@/i18n';
import { newYear, yearComing } from './season';
import { useFireworks } from './store';
import { useToday } from './useToday';

const TILES = [
  ['10', 'Ne', 'Neon', '-rotate-6'],
  ['74', 'W', 'Tungsten', 'rotate-6'],
] as const;

/** On the homepage at New Year: "NeW", in neon and tungsten. Slim, to leave room for the fireworks. */
export function NewYearBanner() {
  const { bannerClosed, closeBanner } = useFireworks();
  useToday();
  // Never in the pre-rendered homepage, which would keep it until the next build.
  if (typeof document === 'undefined' || !newYear() || bannerClosed === String(yearComing())) return null;
  return (
    // The same night blue and gold in both themes.
    <section
      aria-label={tr('New Year message')}
      className="relative mb-6 flex items-center justify-center gap-4 rounded-2xl bg-[#1b2450] py-4 pr-11 pl-4 text-white"
    >
      <div role="img" aria-label={tr('The word new, spelt with neon and tungsten tiles')} className="flex shrink-0 gap-1.5">
        {TILES.map(([number, symbol, name, tilt]) => (
          <span
            key={symbol}
            aria-hidden
            className={`grid h-16 w-14 place-items-center content-center rounded-lg bg-[#f6cf5b] leading-none text-[#1b2450] shadow-lg ${tilt}`}
          >
            <span className="text-[10px]">{number}</span>
            <span className="my-0.5 font-display text-2xl font-semibold">{symbol}</span>
            <span className="text-[10px]">{name}</span>
          </span>
        ))}
      </div>
      <p className="min-w-0 font-display text-2xl leading-tight font-semibold text-balance sm:text-4xl">{tr('Happy New Year!')}</p>
      <button
        type="button"
        onClick={closeBanner}
        aria-label={tr('Close the New Year message')}
        className="absolute top-0.5 right-0.5 grid size-11 place-items-center text-white"
      >
        ✕
      </button>
    </section>
  );
}
