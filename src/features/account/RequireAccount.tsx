import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { TITLES } from '@/app/seo';
import { Page } from '@/ui/Page';
import { Rad } from '@/ui/Rad';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { SignInForm } from './SignInForm';
import { useAccount } from './store';
import { tr } from '@/i18n';

/** What each section offers, shown above the sign-in form. */
const PITCH: Record<string, { title: string; tab: string; text: string }> = {
  learn: {
    title: tr('Learn'),
    tab: TITLES.learn,
    text: tr('Short lessons on GCSE calculations: Rad gives the steps, and you build the answer.'),
  },
  calc: {
    title: tr('Calculations'),
    tab: TITLES.calc,
    text: tr('Build answers from formulas and data chips, with feedback on where a route went wrong.'),
  },
  reagents: { title: tr('Reagents'), tab: TITLES.reagents, text: tr('Learn what each reagent does, and what it leaves alone.') },
  progress: { title: tr('Progress'), tab: tr('Progress'), text: tr('Your accuracy by topic, and the questions due for review.') },
  settings: { title: tr('Settings'), tab: tr('Settings'), text: tr('Your level, your account and how the app looks.') },
};

/** The page itself for a signed-in student; otherwise sign-in, in place, so the address stays the same. */
export function RequireAccount({ children }: { children: ReactNode }) {
  const user = useAccount((s) => s.user);
  return user ? children : <SignInGate />;
}

function SignInGate() {
  const { pathname, search } = useLocation();
  const pitch = PITCH[pathname.split('/')[1]!] ?? PITCH.calc!;
  useDocumentTitle(pitch.tab);
  return (
    <Page>
      <div className="flex items-center gap-3 pt-2 pb-5">
        <Rad pose="pointing" size={72} className="shrink-0" />
        <div>
          <h1 className="text-2xl font-semibold">{pitch.title}</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted">{tr("{0} Sign in to start; it's free.", pitch.text)}</p>
        </div>
      </div>
      <SignInForm next={pathname + search} />
    </Page>
  );
}
