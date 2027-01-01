import { NavLink, useLocation } from 'react-router';
import { useAccount } from '@/features/account/store';
import { ADMIN_PAGE, hasTools } from '@/features/admin/access';
import { BookIcon, CalcIcon, CapIcon, ChartIcon, FlaskIcon, ShieldIcon } from '@/ui/icons';
import { tr } from '@/i18n';

const TABS = [
  { to: '/book', label: tr('Book'), Icon: BookIcon },
  { to: '/reagents', label: tr('Reagents'), Icon: FlaskIcon },
  { to: '/learn', label: tr('Learn'), Icon: CapIcon, badge: tr('New') },
  { to: '/calc', label: tr('Calculations'), Icon: CalcIcon },
  { to: '/progress', label: tr('Progress'), Icon: ChartIcon },
];
/** Only for accounts given one of the owner's tools. */
const ADMIN_TAB = { to: '/admin', label: tr('Admin'), Icon: ShieldIcon, badge: undefined };

export function TabBar() {
  const admin = useAccount((s) => hasTools(s.user));
  const { pathname } = useLocation();
  const tabs = admin ? [...TABS, ADMIN_TAB] : TABS;
  return (
    <nav data-snow-ground aria-label={tr('Main')} className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      {/* Equal tabs, except that on a 320 px phone the longest label takes a little more. Six are a squeeze there: smaller labels, no badge. */}
      <ul
        className={`mx-auto grid max-w-(--w-app) ${admin ? 'grid-cols-[repeat(6,minmax(max-content,1fr))]' : 'grid-cols-[repeat(5,minmax(max-content,1fr))]'}`}
      >
        {tabs.map(({ to, label, Icon, badge }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${admin ? 'px-0.5 max-[374px]:text-[0.6875rem]' : ''} ${isActive || (to === '/admin' && ADMIN_PAGE.test(pathname)) ? 'text-accent' : 'text-muted'}`
              }
            >
              {/* A badge draws the eye to a section worth trying; it is read out with the label. */}
              <span className="relative">
                <Icon />
                {badge && (
                  <span
                    className={`absolute -top-1.5 left-[calc(100%-4px)] rounded-full bg-accent px-1.5 text-[10px] leading-4 font-semibold text-accent-ink ${admin ? 'max-[374px]:hidden' : ''}`}
                  >
                    {badge}
                  </span>
                )}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
