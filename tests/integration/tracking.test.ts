import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('isolated donation tracking', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let donationTag: string;
  const userId = 'tracking-test-user';

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    const [journey] = await fixture.sql<{
      partnershipId: number;
      pointId: number;
      currency: 'MYR';
      defaultAmount: number;
    }>(
      `SELECT partnershipId, pointId, currency, defaultAmount
       FROM DemoJourney WHERE key = 'mcgyver'`,
    );
    const donation = await fixture.rpc<{
      ok: true;
      data: { tag: string };
    }>({
      action: 'createDonation',
      data: {
        partnershipId: journey.partnershipId,
        pointId: journey.pointId,
        currency: journey.currency,
        amount: journey.defaultAmount,
        timezone: 'Asia/Kuala_Lumpur',
        timestamp: '2027-04-01T00:00:00.000Z',
      },
    });
    if (!donation.body.ok) throw new Error(donation.body.error);
    donationTag = donation.body.result.data.tag;
    await fixture.run(
      `INSERT INTO User
       (id, name, email, emailVerified, createdAt, updatedAt, isAnonymous, phoneCallingCode, phoneNumber, phoneNumberVerified)
       VALUES (?, 'Tracking Test', ?, TRUE, ?, ?, FALSE, '+60', '+60123456789', TRUE)`,
      [userId, 'tracking@example.test', '2027-04-01T00:00:00.000Z', '2027-04-01T00:00:00.000Z'],
    );
    await fixture.rpc({ action: 'trackerProfileEnsure', userId });
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it('upserts, updates, and deletes a tracker without leaking database state', async () => {
    for (const timezone of ['Asia/Kuala_Lumpur', 'UTC']) {
      await fixture.rpc({
        action: 'trackingCreate',
        userId,
        donationTag,
        status: 'TRACKING',
        timezone,
      });
    }
    const [tracking] = await fixture.sql<{ id: number; status: string; timezone: string }>(
      'SELECT id, status, timezone FROM Tracking WHERE userId = ? AND donationTag = ?',
      [userId, donationTag],
    );
    expect(tracking).toMatchObject({ status: 'TRACKING', timezone: 'UTC' });

    await fixture.rpc({
      action: 'trackingUpdate',
      ids: [tracking.id],
      status: 'REMITTED',
    });
    const [updated] = await fixture.sql<{ status: string }>(
      'SELECT status FROM Tracking WHERE id = ?',
      [tracking.id],
    );
    expect(updated.status).toBe('REMITTED');

    await fixture.rpc({ action: 'trackingDelete', userId, donationTag });
    const [remaining] = await fixture.sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM Tracking WHERE id = ?',
      [tracking.id],
    );
    expect(remaining.count).toBe(0);
  });

  it('rejects anonymous followers and securely follows, reads, and unfollows an activated user', async () => {
    await fixture.run(
      `INSERT INTO User (id, name, email, emailVerified, createdAt, updatedAt, isAnonymous)
       VALUES ('anonymous-tracker', 'Anonymous', 'anonymous@example.test', FALSE, ?, ?, TRUE)`,
      ['2027-04-01T00:00:00.000Z', '2027-04-01T00:00:00.000Z'],
    );
    const denied = await fixture.rpc(
      { action: 'trackingFollow', userId: 'anonymous-tracker', donationTag, timezone: 'UTC' },
      true,
    );
    expect(denied.response.status).toBe(500);

    await fixture.rpc({
      action: 'trackingFollow',
      userId,
      donationTag,
      timezone: 'Asia/Kuala_Lumpur',
    });
    await fixture.rpc({ action: 'trackingFollow', userId, donationTag, timezone: 'UTC' });
    const followed = await fixture.rpc<{ tracking: Array<{ timezone: string }> }>({
      action: 'trackingRead',
      userId,
      donationTag,
    });
    if (!followed.body.ok) throw new Error(followed.body.error);
    expect(followed.body.result.tracking).toEqual([
      {
        id: expect.any(Number),
        status: 'TRACKING',
        timezone: 'UTC',
        createdAt: expect.any(String),
      },
    ]);
    const listed = await fixture.rpc<Array<{ tag: string }>>({
      action: 'trackingList',
      userId,
    });
    if (!listed.body.ok) throw new Error(listed.body.error);
    expect(listed.body.result).toEqual([{ tag: donationTag }]);

    await fixture.rpc({ action: 'trackingUnfollow', userId, donationTag });
    const unfollowed = await fixture.rpc<{ tracking: unknown[] }>({
      action: 'trackingRead',
      userId,
      donationTag,
    });
    if (!unfollowed.body.ok) throw new Error(unfollowed.body.error);
    expect(unfollowed.body.result.tracking).toEqual([]);
    const emptyList = await fixture.rpc<Array<{ tag: string }>>({
      action: 'trackingList',
      userId,
    });
    if (!emptyList.body.ok) throw new Error(emptyList.body.error);
    expect(emptyList.body.result).toEqual([]);
  });

  it('keeps followed donations while globally pausing and resuming KUL notifications', async () => {
    await fixture.rpc({ action: 'trackerProfileEnsure', userId });
    const profiles = await fixture.sql<{
      count: number;
      enabled: boolean;
      serviceTag: string;
    }>(
      `SELECT COUNT(*) AS count,
              tp.whatsappNotificationsEnabled AS enabled,
              s.tag AS serviceTag
       FROM TrackerProfile tp
       JOIN Service s ON s.id = tp.serviceId
       WHERE tp.userId = ?
       GROUP BY tp.whatsappNotificationsEnabled, s.tag`,
      [userId],
    );
    expect(profiles[0]).toMatchObject({ count: 1, enabled: true, serviceTag: 'KUL' });

    await fixture.rpc({
      action: 'trackingFollow',
      userId,
      donationTag,
      timezone: 'Asia/Kuala_Lumpur',
    });
    await fixture.run('UPDATE Donation SET status = ? WHERE tag = ?', ['ISSUED', donationTag]);
    const enabled = await fixture.rpc<{ remittance: number }>({ action: 'notifiableCounts' });
    if (!enabled.body.ok) throw new Error(enabled.body.error);
    expect(enabled.body.result.remittance).toBe(1);

    await fixture.run(
      `UPDATE TrackerProfile SET whatsappNotificationsEnabled = false WHERE userId = ?`,
      [userId],
    );
    const paused = await fixture.rpc<{ remittance: number }>({ action: 'notifiableCounts' });
    if (!paused.body.ok) throw new Error(paused.body.error);
    expect(paused.body.result.remittance).toBe(0);
    const [stillFollowing] = await fixture.sql<{ count: number }>(
      'SELECT COUNT(*) AS count FROM Tracking WHERE userId = ? AND donationTag = ?',
      [userId, donationTag],
    );
    expect(stillFollowing.count).toBe(1);

    await fixture.run(
      `UPDATE TrackerProfile SET whatsappNotificationsEnabled = true WHERE userId = ?`,
      [userId],
    );
    const resumed = await fixture.rpc<{ remittance: number }>({ action: 'notifiableCounts' });
    if (!resumed.body.ok) throw new Error(resumed.body.error);
    expect(resumed.body.result.remittance).toBe(1);
    await fixture.rpc({ action: 'trackingUnfollow', userId, donationTag });
  });

  it('cascades tracker memberships and followed donations when an account is deleted', async () => {
    const deletedUserId = 'deleted-tracker';
    await fixture.run(
      `INSERT INTO User (id, name, email, emailVerified, createdAt, updatedAt, isAnonymous)
       VALUES (?, 'Deleted Tracker', ?, TRUE, ?, ?, FALSE)`,
      [
        deletedUserId,
        'deleted@example.test',
        '2027-04-01T00:00:00.000Z',
        '2027-04-01T00:00:00.000Z',
      ],
    );
    await fixture.rpc({ action: 'trackerProfileEnsure', userId: deletedUserId });
    await fixture.rpc({
      action: 'trackingCreate',
      userId: deletedUserId,
      donationTag,
      status: 'TRACKING',
      timezone: 'UTC',
    });
    await fixture.run('DELETE FROM User WHERE id = ?', [deletedUserId]);
    const [rows] = await fixture.sql<{ profiles: number; trackings: number }>(
      `SELECT
         (SELECT COUNT(*) FROM TrackerProfile WHERE userId = ?) AS profiles,
         (SELECT COUNT(*) FROM Tracking WHERE userId = ?) AS trackings`,
      [deletedUserId, deletedUserId],
    );
    expect(rows).toEqual({ profiles: 0, trackings: 0 });
  });

  it('only stages activation phone numbers for anonymous users', async () => {
    const rejected = await fixture.rpc(
      {
        action: 'activationStagePhone',
        userId,
        callingCode: '+60',
        phone: '199999999',
      },
      true,
    );
    expect(rejected.response.status).toBe(500);
    const [registered] = await fixture.sql<{ phoneNumber: string }>(
      'SELECT phoneNumber FROM User WHERE id = ?',
      [userId],
    );
    expect(registered.phoneNumber).toBe('+60123456789');

    await fixture.rpc({
      action: 'activationStagePhone',
      userId: 'anonymous-tracker',
      callingCode: '+60',
      phone: '188888888',
    });
    const [anonymous] = await fixture.sql<{ phoneNumber: string; phoneCallingCode: string }>(
      'SELECT phoneNumber, phoneCallingCode FROM User WHERE id = ?',
      ['anonymous-tracker'],
    );
    expect(anonymous).toEqual({ phoneNumber: '+60188888888', phoneCallingCode: '+60' });
  });
});
