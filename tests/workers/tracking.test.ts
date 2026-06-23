import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startWorkerFixture } from '@/tests/workers/fixture';

describe.sequential('isolated donation tracking in workerd', () => {
  let fixture: Awaited<ReturnType<typeof startWorkerFixture>>;
  let donationTag: string;
  const userId = 'tracking-test-user';

  beforeAll(async () => {
    fixture = await startWorkerFixture();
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
       (id, name, email, emailVerified, createdAt, updatedAt, isAnonymous)
       VALUES (?, 'Tracking Test', ?, 1, ?, ?, 0)`,
      [userId, 'tracking@example.test', '2027-04-01T00:00:00.000Z', '2027-04-01T00:00:00.000Z'],
    );
  });

  afterAll(async () => {
    await fixture?.worker.dispose();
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
});
