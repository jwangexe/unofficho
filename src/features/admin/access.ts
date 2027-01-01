/** Which of the owner's tools an account may open. Only for what to show: the Worker checks every request itself. */
import type { User } from '@/features/account/api';
import type { Privilege } from '../../../worker/privileges';

export const can = (user: User | null, privilege: Privilege) => !!user && (!!user.admin || !!user.privileges?.includes(privilege));
export const canReview = (user: User | null) => !!user && (!!user.admin || !!user.reviewLevels?.length);
/** Whether to show the Admin tab. */
export const hasTools = (user: User | null) => can(user, 'suggestions') || can(user, 'stats') || canReview(user);

/** The pages under the Admin tab. */
export const ADMIN_PAGE = /^\/(admin|inbox|stats|review)(\/|$)/;
