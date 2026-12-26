import { useAccount } from '@/features/account/store';
import { tr } from '@/i18n';
import { christmas, snowSeason } from './season';
import { useSnow } from './store';

/** The snow's off switch for visitors with no account: the rest are in Settings, which needs one. Under the page's footer. */
export function PublicSnowSwitch({ path }: { path: string }) {
  const signedOut = useAccount((s) => s.user === null);
  const { on, set, cardClosed } = useSnow();
  // The homepage's Christmas card has its own switch, and the demo is one full-height screen.
  const card = path === '/' && christmas() && cardClosed !== String(new Date().getFullYear());
  if (!signedOut || !snowSeason() || card || path === '/demo') return null;
  return (
    <div className="flex justify-center px-4 pb-2 print:hidden">
      <button type="button" onClick={() => set(!on)} className="min-h-11 text-sm font-medium text-accent underline underline-offset-4">
        {on ? tr('Turn the snow off') : tr('Let it snow')}
      </button>
    </div>
  );
}
