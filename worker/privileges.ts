/** The owner's tools that a super admin can open to another account, one by one (users.privileges). Reviewing goes by level instead. */
export const PRIVILEGES = ['suggestions', 'stats'] as const;
export type Privilege = (typeof PRIVILEGES)[number];
