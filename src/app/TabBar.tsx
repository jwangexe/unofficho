import { NavLink } from 'react-router';
import { BookIcon, CalcIcon, ChartIcon, FlaskIcon } from '@/ui/icons';

const tabs = [
  { to: '/book', label: 'Book', Icon: BookIcon },
  { to: '/reagents', label: 'Reagents', Icon: FlaskIcon },
  { to: '/calc', label: 'Calculations', Icon: CalcIcon, badge: 'New' },
  { to: '/progress', label: 'Progress', Icon: ChartIcon },
];

export function TabBar() {
  return (
    <nav aria-label="Main" className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-(--w-app) grid-cols-4">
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
