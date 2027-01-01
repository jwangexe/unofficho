/** The owner's password (ADMIN_TOKEN) for /review, /inbox and /stats, if this device has it. An account given the tool works without. */
export const OWNER_KEY = 'unofficho.inboxToken';
/** The last totals /stats showed. Change the key if `Stats` changes shape, so that old ones are not shown. */
export const LAST_STATS_KEY = 'unofficho.stats.3';

export const readOwnerPassword = () => {
  try {
    return localStorage.getItem(OWNER_KEY) ?? '';
  } catch {
    return '';
  }
};
export function keepOwnerPassword(password: string) {
  try {
    localStorage.setItem(OWNER_KEY, password);
  } catch {
    // Kept for this visit only.
  }
}
export function forgetOwnerPassword() {
  try {
    localStorage.removeItem(OWNER_KEY);
  } catch {
    // Nothing stored.
  }
}
/** Signing out: the next person on this device must not find the owner's pages open. */
export function forgetOwner() {
  forgetOwnerPassword();
  try {
    localStorage.removeItem(LAST_STATS_KEY);
  } catch {
    // Nothing stored.
  }
}
