import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTracking, deleteTracking } from '@/repositories/tracking';
import { ensureTrackerProfile } from '@/services/account/tracker/profile';
import { getDonationTag, getFollowingDonations } from '@/services/tracking';
import { readTrackingDonation } from '@/services/tracking/donation';
import { followDonation, unfollowDonation } from '@/services/tracking/follow';
import { makeDonation } from '@/tests/integration/donations';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('isolated donation tracking', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let donationTag: string;
  const userId = 'tracking-test-user';

  async function addUser(id: string, name: string, isAnonymous = false) {
    const at = new Date('2027-04-01T00:00:00.000Z');
    await fixture.client.user.create({
      data: {
        id,
        name,
        email: `${id}@example.test`,
        emailVerified: !isAnonymous,
        createdAt: at,
        updatedAt: at,
        isAnonymous,
      },
    });
  }

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    const { client } = fixture;
    const { partnershipId, pointId, currency, amounts } =
      await client.demoJourney.findUniqueOrThrow({ where: { key: 'mcgyver' } });
    ({ tag: donationTag } = await makeDonation(client, {
      partnershipId,
      pointId,
      currency,
      amount: amounts[0],
      timezone: 'Asia/Kuala_Lumpur',
      timestamp: new Date('2027-04-01T00:00:00.000Z'),
    }));
    await addUser(userId, 'Tracking Test');
    await ensureTrackerProfile(userId, client);
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it('upserts and deletes a tracker without leaking database state', async () => {
    const { client } = fixture;
    for (const timezone of ['Asia/Kuala_Lumpur', 'UTC']) {
      await createTracking(client, {
        userId,
        donationTag,
        status: 'TRACKING',
        timezone,
      });
    }
    const trackings = await client.tracking.findMany({ where: { userId, donationTag } });
    expect(trackings).toMatchObject([{ status: 'TRACKING', timezone: 'UTC' }]);
    const [{ id }] = trackings;
    // The numbers count up, so one must not lead anyone else to the donation.
    expect(await getDonationTag(id, userId, client)).toEqual({ donationTag });
    expect(await getDonationTag(id, 'someone-else', client)).toBeNull();

    await deleteTracking(client, { userId, donationTag });
    expect(await client.tracking.count({ where: { id } })).toBe(0);
  });

  it('lets anonymous and signed-in visitors follow, and reads and unfollows only their own', async () => {
    const { client } = fixture;
    await addUser('anonymous-tracker', 'Anonymous', true);
    await followDonation(
      {
        userId: 'anonymous-tracker',
        donationTag,
        timezone: 'UTC',
      },
      client,
    );

    for (const timezone of ['Asia/Kuala_Lumpur', 'UTC']) {
      await followDonation({ userId, donationTag, timezone }, client);
    }
    const followed = await readTrackingDonation(donationTag, userId, client);
    expect(followed?.tracking).toEqual([
      {
        id: expect.any(Number),
        status: 'TRACKING',
        timezone: 'UTC',
        createdAt: expect.any(Date),
      },
    ]);
    expect(await getFollowingDonations(userId, client)).toEqual([{ tag: donationTag }]);

    await unfollowDonation({ userId, donationTag }, client);
    const unfollowed = await readTrackingDonation(donationTag, userId, client);
    expect(unfollowed?.tracking).toEqual([]);
    expect(await getFollowingDonations(userId, client)).toEqual([]);
    expect(await getFollowingDonations('anonymous-tracker', client)).toEqual([
      { tag: donationTag },
    ]);
  });

  it('cascades tracker memberships and followed donations when an account is deleted', async () => {
    const { client } = fixture;
    const deletedUserId = 'deleted-tracker';
    await addUser(deletedUserId, 'Deleted Tracker');
    await ensureTrackerProfile(deletedUserId, client);
    await createTracking(client, {
      userId: deletedUserId,
      donationTag,
      status: 'TRACKING',
      timezone: 'UTC',
    });
    await client.user.delete({ where: { id: deletedUserId } });
    expect({
      profiles: await client.trackerProfile.count({ where: { userId: deletedUserId } }),
      trackings: await client.tracking.count({ where: { userId: deletedUserId } }),
    }).toEqual({ profiles: 0, trackings: 0 });
  });
});
