import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startWorkerFixture } from '@/tests/workers/fixture';

describe.sequential('isolated donation collection in workerd', () => {
  let fixture: Awaited<ReturnType<typeof startWorkerFixture>>;

  beforeAll(async () => {
    fixture = await startWorkerFixture();
  });

  afterAll(async () => {
    await fixture?.worker.dispose();
  });

  it('provides a valid seeded partnership and point topology for every demo journey', async () => {
    const journeys = await fixture.sql<{
      key: string;
      partnershipId: number;
      pointId: number;
      partnershipMerchantId: number;
      pointMerchantId: number;
    }>(
      `SELECT d.key, d.partnershipId, d.pointId,
              p.merchantId AS partnershipMerchantId, s.merchantId AS pointMerchantId
       FROM DemoJourney d
       JOIN Partnership p ON p.id = d.partnershipId
       JOIN Point pt ON pt.id = d.pointId
       JOIN Site s ON s.id = pt.siteId
       ORDER BY d.position`,
    );

    expect(journeys).toHaveLength(5);
    expect(
      journeys.every((journey) => journey.partnershipMerchantId === journey.pointMerchantId),
    ).toBe(true);
    expect(new Set(journeys.map(({ key }) => key))).toEqual(
      new Set(['mcgyver', 'besco', 'melodies', 'airmalaysia', 'chris']),
    );
  });

  it('creates one traceable donation for every demo through the active collection service', async () => {
    const journeys = await fixture.sql<{
      key: string;
      partnershipId: number;
      pointId: number;
      currency: 'MYR';
      defaultAmount: number;
    }>(
      `SELECT key, partnershipId, pointId, currency, defaultAmount
       FROM DemoJourney ORDER BY position`,
    );
    const tags: string[] = [];

    for (const [index, journey] of journeys.entries()) {
      const created = await fixture.rpc<{
        ok: true;
        data: { tag: string; slug: string };
        message: string;
      }>({
        action: 'createDonation',
        data: {
          partnershipId: journey.partnershipId,
          pointId: journey.pointId,
          currency: journey.currency,
          amount: journey.defaultAmount,
          timezone: 'Asia/Kuala_Lumpur',
          timestamp: `2027-03-01T00:0${index}:00.000Z`,
        },
      });
      if (!created.body.ok) throw new Error(created.body.error);
      expect(created.body.result.ok).toBe(true);
      tags.push(created.body.result.data.tag);
    }

    const placeholders = tags.map(() => '?').join(', ');
    const donations = await fixture.sql<{
      tag: string;
      amount: number;
      status: string;
      acknowledgementTag: string;
    }>(
      `SELECT tag, amount, status, acknowledgementTag FROM Donation
       WHERE tag IN (${placeholders}) ORDER BY createdAt`,
      tags,
    );
    expect(donations).toHaveLength(5);
    expect(donations.every(({ status }) => status === 'ACKNOWLEDGED')).toBe(true);
    expect(donations.every(({ acknowledgementTag }) => acknowledgementTag.startsWith('ACK-'))).toBe(
      true,
    );
  });

  it('rejects a donation point belonging to a different merchant', async () => {
    const journeys = await fixture.sql<{ partnershipId: number; pointId: number }>(
      'SELECT partnershipId, pointId FROM DemoJourney ORDER BY position LIMIT 2',
    );
    const failed = await fixture.rpc(
      {
        action: 'createDonation',
        data: {
          partnershipId: journeys[0].partnershipId,
          pointId: journeys[1].pointId,
          amount: 100,
          timezone: 'Asia/Kuala_Lumpur',
          timestamp: '2027-03-01T01:00:00.000Z',
        },
      },
      true,
    );
    expect(failed.response.status).toBe(500);
    if (failed.body.ok) throw new Error('Invalid donation topology unexpectedly succeeded');
    expect(failed.body.error).not.toBe('');
  });
});
