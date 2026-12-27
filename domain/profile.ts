import { addMonths } from '@/domain/campaign';

/** How long a profile is kept after it was last used. The terms page states this too. */
export const PROFILE_RETENTION_MONTHS = 12;

/** Longer than for donors, because a staff account can move everyone's donations. */
export const MIN_STAFF_PASSWORD_LENGTH = 13;

/** Profiles last used before this time are deleted. */
export function unusedProfileCutoff(at: Date) {
  return addMonths(at, -PROFILE_RETENTION_MONTHS);
}
