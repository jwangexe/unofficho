import { HEARD_FROM, type HeardFrom } from './heard';
import { tr } from '@/i18n';

const label = (source: HeardFrom): string =>
  ({
    peers: tr('Friends or classmates'),
    teacher: tr('Teacher'),
    linkedin: 'LinkedIn',
    instagram: 'Instagram',
    x: 'X',
    discord: 'Discord',
    reddit: 'Reddit',
    search: tr('Search engine'),
    other: tr('Somewhere else'),
  })[source];

/** The optional "how did you find out" question: any number of ticks, in the sign-up form and the popup after Google sign-in. */
export function HeardFromField({ value, onChange }: { value: HeardFrom[]; onChange: (sources: HeardFrom[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{tr('How did you find out about UnoffIChO? (optional)')}</legend>
      <div className="grid grid-cols-2 gap-x-3">
        {HEARD_FROM.map((source) => (
          <label key={source} className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-accent"
              checked={value.includes(source)}
              onChange={(e) => onChange(e.target.checked ? [...value, source] : value.filter((s) => s !== source))}
            />
            {label(source)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
