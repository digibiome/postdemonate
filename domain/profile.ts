import { addMonths } from '@/domain/campaign';

/** How long a profile is kept after it was last used. The terms page states this too. */
export const PROFILE_RETENTION_MONTHS = 12;

/** Profiles last used before this time are deleted. */
export function unusedProfileCutoff(at: Date) {
  return addMonths(at, -PROFILE_RETENTION_MONTHS);
}
