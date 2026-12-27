/** The terms promise to delete profiles that were not used in the previous four weeks. */
export const UNUSED_PROFILE_DAYS = 28;

/** "Towards the end of each month": from this day until the month ends, in Malaysia. */
export const PROFILE_REMOVAL_FROM_DAY = 28;

const DAY_MS = 24 * 60 * 60_000;
// Malaysia has no daylight saving time.
const MALAYSIA_OFFSET_MS = 8 * 60 * 60_000;

export function isProfileRemovalDay(at: Date) {
  return new Date(at.getTime() + MALAYSIA_OFFSET_MS).getUTCDate() >= PROFILE_REMOVAL_FROM_DAY;
}

/** Profiles last used before this time are unused. */
export function unusedProfileCutoff(at: Date) {
  return new Date(at.getTime() - UNUSED_PROFILE_DAYS * DAY_MS);
}

/** The latest moment, up to the given time, at which unused profiles are deleted. */
export function lastProfileRemovalAt(at: Date) {
  if (isProfileRemovalDay(at)) return at;
  const local = new Date(at.getTime() + MALAYSIA_OFFSET_MS);
  const monthStart = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1);
  return new Date(monthStart - MALAYSIA_OFFSET_MS - 1);
}
