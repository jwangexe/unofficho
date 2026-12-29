import { tr } from '@/i18n';
import { fireworksAt } from './season';
import { useFireworks } from './store';
import { useToday } from './useToday';

/** Stops the fireworks, or sets them off again. Under the homepage's footer, for everyone: they are nowhere else, so not in Settings. */
export function FireworksSwitch({ path }: { path: string }) {
  const { on, set } = useFireworks();
  useToday();
  if (!fireworksAt(path)) return null;
  return (
    <div className="flex justify-center px-4 pb-2 print:hidden">
      <button type="button" onClick={() => set(!on)} className="min-h-11 text-sm font-medium text-accent underline underline-offset-4">
        {on ? tr('Turn the fireworks off') : tr('Set off fireworks')}
      </button>
    </div>
  );
}
