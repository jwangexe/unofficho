import { NavLink } from 'react-router';
import { BookIcon, CalcIcon, CapIcon, ChartIcon, FlaskIcon } from '@/ui/icons';
import { tr } from '@/i18n';

const tabs = [
  { to: '/book', label: tr('Book'), Icon: BookIcon },
  { to: '/reagents', label: tr('Reagents'), Icon: FlaskIcon },
  { to: '/learn', label: tr('Learn'), Icon: CapIcon, badge: tr('New') },
  { to: '/calc', label: tr('Calculations'), Icon: CalcIcon },
  { to: '/progress', label: tr('Progress'), Icon: ChartIcon },
];

export function TabBar() {
  return (
    <nav data-snow-ground aria-label={tr('Main')} className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      {/* Equal tabs, except that on a 320 px phone the longest label takes a little more. */}
      <ul className="mx-auto grid max-w-(--w-app) grid-cols-[repeat(5,minmax(max-content,1fr))]">
        {tabs.map(({ to, label, Icon, badge }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${isActive ? 'text-accent' : 'text-muted'}`
              }
            >
              {/* A badge draws the eye to a section worth trying; it is read out with the label. */}
              <span className="relative">
                <Icon />
                {badge && (
                  <span className="absolute -top-1.5 left-[calc(100%-4px)] rounded-full bg-accent px-1.5 text-[10px] leading-4 font-semibold text-accent-ink">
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
