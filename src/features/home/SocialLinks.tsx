import { SOCIAL } from '@/app/brand';
import { InstagramIcon, XIcon } from '@/ui/icons';
import { tr } from '@/i18n';

const ICONS = { X: XIcon, Instagram: InstagramIcon };

/**
 * The app's own accounts, at the bottom right of the homepage. An account with no address yet is left out. On a wide screen they
 * stay in the corner, beside the text; a phone has no room for that, so there they end the page.
 */
export function SocialLinks({ accounts = SOCIAL }: { accounts?: Record<keyof typeof ICONS, string> }) {
  const shown = (Object.keys(ICONS) as (keyof typeof ICONS)[]).filter((name) => accounts[name]);
  if (!shown.length) return null;
  return (
    <ul className="pointer-events-none flex justify-end px-3 pb-3 min-[1000px]:sticky min-[1000px]:bottom-0 min-[1000px]:-mt-14">
      {shown.map((name) => {
        const Icon = ICONS[name];
        return (
          <li key={name}>
            <a
              href={accounts[name]}
              rel="me"
              aria-label={tr('UnoffIChO on {0}', name)}
              className="pointer-events-auto grid size-11 place-items-center rounded-md text-muted hover:text-text"
            >
              <Icon width={22} height={22} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
