import { Link } from 'react-router';
import { useAccount } from '@/features/account/store';
import { hasTools } from './access';

/** Above each tool, for accounts that have the Admin tab. */
export function BackToAdmin() {
  const shown = useAccount((s) => hasTools(s.user));
  return shown ? (
    <Link to="/admin" className="inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4">
      ← Admin
    </Link>
  ) : null;
}
