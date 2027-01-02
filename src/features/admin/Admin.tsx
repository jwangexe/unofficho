/**
 * The Admin tab (/admin): a card for each of the owner's tools this account may open, and for super admins who may open what
 * (/admin/people). In English, like the tools.
 */
import type { ReactNode } from 'react';
import { Link, Route, Routes } from 'react-router';
import { LEVELS } from '@/data/levels';
import { SignInForm } from '@/features/account/SignInForm';
import { useAccount } from '@/features/account/store';
import { Page } from '@/ui/Page';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { can, canReview, hasTools } from './access';
import { People } from './People';
import { Users } from './Users';

function Tool({ to, name, children }: { to: string; name: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="flex min-h-11 items-center gap-3 rounded-2xl bg-surface p-4 active:opacity-80">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{name}</span>
          <span className="block text-sm text-muted">{children}</span>
        </span>
        <span aria-hidden className="text-muted">
          ›
        </span>
      </Link>
    </li>
  );
}

function Tools() {
  useDocumentTitle('Admin');
  const user = useAccount((s) => s.user);
  if (!user)
    return (
      <Page title="Admin">
        <SignInForm next="/admin" />
      </Page>
    );
  return (
    <Page title="Admin">
      {hasTools(user) ? (
        <ul className="space-y-2">
          {can(user, 'suggestions') && (
            <Tool to="/inbox" name="Suggestions">
              Read what people sent
            </Tool>
          )}
          {can(user, 'stats') && (
            <Tool to="/stats" name="Stats">
              Students, countries and time in the app
            </Tool>
          )}
          {canReview(user) && (
            <Tool to="/review" name="Review">
              {user.admin ? 'Check questions, and see what reviewers found' : user.reviewLevels!.map((l) => LEVELS[l].name).join(', ')}
            </Tool>
          )}
          {user.admin && (
            <Tool to="/admin/users" name="Users">
              Everyone with an account: filter them, and send an email
            </Tool>
          )}
          {user.admin && (
            <Tool to="/admin/people" name="People">
              Choose who can use these tools
            </Tool>
          )}
        </ul>
      ) : (
        <p className="text-muted">
          This account has no admin tools. If you were asked to help, tell the author which email you signed up with.
        </p>
      )}
    </Page>
  );
}

export default function Admin() {
  const superAdmin = useAccount((s) => !!s.user?.admin);
  return (
    <Routes>
      {superAdmin && <Route path="people" element={<People />} />}
      {superAdmin && <Route path="users" element={<Users />} />}
      <Route path="*" element={<Tools />} />
    </Routes>
  );
}
