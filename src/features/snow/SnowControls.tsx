import { tr } from '@/i18n';
import { TUNING, type Tuning } from './physics';
import { useSnow } from './store';

const SLIDERS: readonly { key: keyof Tuning; label: string }[] = [
  { key: 'amount', label: tr('Amount of snow') },
  { key: 'fall', label: tr('Falling speed') },
  { key: 'wind', label: tr('Wind speed') },
  { key: 'touch', label: tr('Cursor strength') },
  { key: 'size', label: tr('Flake size') },
  { key: 'depth', label: tr('Depth of the drifts') },
];

/** A slider for each part of the snow, as a percentage of how it normally is. */
export function SnowControls() {
  const { tuning, tune, reset } = useSnow();
  return (
    <div role="group" aria-label={tr('Snow settings')} className="grid gap-x-6 sm:grid-cols-2">
      <p className="hidden py-2 text-sm text-muted sm:col-span-2 pointer-fine:block">
        {tr(
          'With a mouse, roll the snow at the bottom of the page into balls, and stack them to build a snowman. Double-click a ball to break it up.',
        )}
      </p>
      {SLIDERS.map(({ key, label }) => {
        const percent = `${Math.round(tuning[key] * 100)}%`;
        return (
          <label key={key} className="block text-sm">
            <span className="flex justify-between gap-2 pt-1">
              <span className="font-medium">{label}</span>
              <span aria-hidden className="text-muted tabular-nums">
                {percent}
              </span>
            </span>
            <input
              type="range"
              min={TUNING[key].min}
              max={TUNING[key].max}
              step={0.1}
              value={tuning[key]}
              aria-valuetext={percent}
              onChange={(e) => tune(key, Number(e.target.value))}
              className="h-11 w-full accent-accent"
            />
          </label>
        );
      })}
      <button
        type="button"
        onClick={reset}
        className="min-h-11 justify-self-start text-sm font-medium text-accent underline underline-offset-4"
      >
        {tr('Back to normal snow')}
      </button>
    </div>
  );
}
