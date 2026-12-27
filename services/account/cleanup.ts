import type { PrismaClient } from '@/database/resources/client';
import type { UserWhereInput } from '@/database/resources/models/User';
import { isProfileRemovalDay, lastProfileRemovalAt, unusedProfileCutoff } from '@/domain/profile';

// Per scheduler minute, so that a large backlog is spread over many short deletions.
const PROFILES_PER_RUN = 1000;

const unusedSince = (cutoff: Date): UserWhereInput => ({ lastUsedAt: { lt: cutoff } });

/**
 * Deletes profiles that were not used in the previous four weeks, on the last days of each
 * month. Their sessions, passwords, followed donations and notifications go with them;
 * donations stay. This cannot be undone.
 */
export async function removeUnusedProfiles(client: PrismaClient, at: Date) {
  if (!isProfileRemovalDay(at)) return 0;
  // Sign-in and reset attempts hold email addresses, and nothing else reliably clears them.
  await client.verification.deleteMany({ where: { expiresAt: { lt: at } } });

  const unused = unusedSince(unusedProfileCutoff(at));
  const users = await client.user.findMany({
    where: unused,
    orderBy: { lastUsedAt: 'asc' },
    take: PROFILES_PER_RUN,
    select: { id: true },
  });
  if (users.length === 0) return 0;
  // Checked again here, so that someone who returns in between keeps their profile.
  const { count } = await client.user.deleteMany({
    where: { ...unused, id: { in: users.map(({ id }) => id) } },
  });
  return count;
}

/**
 * Runs with every scheduler minute, when the database is awake anyway. A failure is logged and
 * left for the next minute, so that it never holds up donations or payments.
 */
export async function keepProfilesCurrent(client: PrismaClient, at: Date) {
  try {
    const removed = await removeUnusedProfiles(client, at);
    if (removed > 0) {
      console.dir({ message: 'unused profiles removed', at: at.toISOString(), removed });
    }
  } catch (error) {
    console.error('Removing unused profiles failed', error);
  }
}

/** What `removeUnusedProfiles` would have removed by a given time, if nobody returns. */
export async function previewUnusedProfileRemoval(client: PrismaClient, at: Date) {
  const cutoff = unusedProfileCutoff(lastProfileRemovalAt(at));
  const user = unusedSince(cutoff);
  const [profiles, anonymous, followedDonations, devices] = await Promise.all([
    client.user.count({ where: user }),
    client.user.count({ where: { ...user, isAnonymous: true } }),
    client.tracking.count({ where: { user } }),
    client.pushSubscription.count({ where: { user } }),
  ]);
  return { cutoff, accounts: profiles - anonymous, anonymous, followedDonations, devices };
}
