import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { handleDonate } from '@/actions/collection/donation';
import { Prisma } from '@/database/resources/client';
import { DonationErrorCode, mapDonateError } from '@/domain/errors/donation';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { formatTimestamp } from '@/domain/tags';
import type { ActionResult } from '@/domain/types';
import type { DonateResponse } from '@/services/collection/types';
import { startDatabaseFixture } from '@/tests/integration/fixture';

// The checkout action needs a request context that Vitest does not provide.
vi.mock('next/server', () => ({ after: vi.fn(), connection: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock('@/services/account/session/server', () => ({ ensureSession: vi.fn() }));

describe.sequential('isolated donation collection', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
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
      amounts: number[];
    }>(
      `SELECT key, partnershipId, pointId, currency, amounts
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
          amount: journey.amounts[0],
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

  describe('failed donations', () => {
    let journeys: {
      key: string;
      partnershipId: number;
      pointId: number;
      amounts: number[];
    }[];

    beforeAll(async () => {
      journeys = await fixture.sql(
        'SELECT key, partnershipId, pointId, amounts FROM DemoJourney ORDER BY position',
      );
    });

    async function attemptDonation(data: {
      partnershipId: number;
      pointId: number;
      timestamp: string;
      amount?: number;
    }) {
      const response = await fixture.rpc<ActionResult<DonateResponse>>({
        action: 'createDonation',
        data: { currency: 'MYR', amount: 100, timezone: 'Asia/Kuala_Lumpur', ...data },
      });
      if (!response.body.ok) throw new Error(response.body.error);
      return response.body.result;
    }

    async function countDonations() {
      const [{ total }] = await fixture.sql<{ total: number }>(
        'SELECT COUNT(*) AS total FROM Donation',
      );
      return total;
    }

    it('returns point not found for a point belonging to a different merchant', async () => {
      const before = await countDonations();
      const result = await attemptDonation({
        partnershipId: journeys[0].partnershipId,
        pointId: journeys[1].pointId,
        timestamp: '2027-03-01T01:00:00.000Z',
      });
      expect(result).toMatchObject({
        ok: false,
        errorCode: MerchantErrorCode.POINT_NOT_FOUND,
        field: 'pointId',
        message: expect.stringMatching(/\S/),
      });
      expect(await countDonations()).toBe(before);
    });

    it('returns partnership not found for an unknown partnership', async () => {
      const before = await countDonations();
      const result = await attemptDonation({
        partnershipId: 999_999,
        pointId: journeys[0].pointId,
        timestamp: '2027-03-01T01:01:00.000Z',
      });
      expect(result).toMatchObject({
        ok: false,
        errorCode: PartnershipErrorCode.PARTNERSHIP_NOT_FOUND,
        field: 'partnershipId',
        message: expect.stringMatching(/\S/),
      });
      expect(await countDonations()).toBe(before);
    });

    it('returns a duplicate error when the donation tag already exists', async () => {
      const donation = {
        partnershipId: journeys[0].partnershipId,
        pointId: journeys[0].pointId,
        timestamp: '2027-03-01T01:02:00.000Z',
      };
      expect(await attemptDonation(donation)).toMatchObject({ ok: true });
      const before = await countDonations();
      expect(await attemptDonation(donation)).toMatchObject({
        ok: false,
        errorCode: DonationErrorCode.DONATION_DUPLICATE,
        message: 'This donation has already been recorded.',
      });
      expect(await countDonations()).toBe(before);
    });

    it('does not report other unique constraint failures as a duplicate donation', () => {
      const collision = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { modelName: 'Acknowledgement' },
      });
      expect(mapDonateError(collision)).toMatchObject({ ok: false, errorCode: 'UNKNOWN_ERROR' });
    });

    it.each([0, -100, 8.5])('rejects %d as an amount', async (amount) => {
      const before = await countDonations();
      for (const { partnershipId, pointId } of journeys) {
        expect(
          await attemptDonation({
            partnershipId,
            pointId,
            amount,
            timestamp: '2027-03-01T02:00:00.000Z',
          }),
        ).toMatchObject({
          ok: false,
          errorCode: DonationErrorCode.INVALID_AMOUNT,
          field: 'amount',
        });
      }
      expect(await countDonations()).toBe(before);
    });

    it('rejects amounts that a journey does not offer', async () => {
      const before = await countDonations();
      for (const { key, partnershipId, pointId, amounts: offered } of journeys) {
        // 500 is a McGyver amount, so it must not be accepted by the fixed-amount journeys.
        const amounts = key === 'mcgyver' ? [9, 101, 7500] : [500, offered[0] + 1];
        for (const amount of amounts) {
          expect(
            await attemptDonation({
              partnershipId,
              pointId,
              amount,
              timestamp: '2027-03-01T02:01:00.000Z',
            }),
            `${key} ${amount}`,
          ).toMatchObject({ ok: false, errorCode: DonationErrorCode.INVALID_AMOUNT });
        }
      }
      expect(await countDonations()).toBe(before);
    });

    it.each([8, 100, 500])('accepts the McGyver amount %d', async (amount) => {
      const { partnershipId, pointId } = journeys.find(({ key }) => key === 'mcgyver')!;
      expect(
        await attemptDonation({
          partnershipId,
          pointId,
          amount,
          timestamp: '2027-03-01T02:02:00.000Z',
        }),
      ).toMatchObject({ ok: true });
    });

    it.each([
      ['mcgyver', '0'],
      ['mcgyver', '250'],
      ['besco', '-100'],
      ['besco', '500'],
    ])('returns the amount error from the %s checkout action for %s', async (demoKey, amount) => {
      const before = await countDonations();
      const formData = new FormData();
      formData.set('demoKey', demoKey);
      formData.set('amount', amount);
      formData.set('timezone', 'Asia/Kuala_Lumpur');

      await expect(handleDonate(undefined, formData)).resolves.toMatchObject({
        ok: false,
        errorCode: DonationErrorCode.INVALID_AMOUNT,
        field: 'amount',
        message: 'Invalid donation amount.',
      });
      expect(await countDonations()).toBe(before);
    });

    it('returns the duplicate error from the checkout action instead of throwing', async () => {
      const formData = new FormData();
      formData.set('demoKey', journeys[0].key);
      formData.set('amount', '100');
      formData.set('timezone', 'Asia/Kuala_Lumpur');

      vi.useFakeTimers({ now: new Date('2027-03-01T01:03:00.000Z'), toFake: ['Date'] });
      try {
        await expect(handleDonate(undefined, formData)).rejects.toThrow(
          `REDIRECT /${journeys[0].key}/receipt/`,
        );
        await expect(handleDonate(undefined, formData)).resolves.toMatchObject({
          ok: false,
          errorCode: DonationErrorCode.DONATION_DUPLICATE,
          message: 'This donation has already been recorded.',
        });
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('dates a checkout donation when the server receives it, whatever the form says', async () => {
    const formData = new FormData();
    formData.set('demoKey', 'mcgyver');
    formData.set('amount', '100');
    formData.set('timestamp', '2020-01-01T00:00:00.000Z');
    formData.set('timezone', 'Asia/Tokyo');

    const before = new Date();
    const error = await handleDonate(undefined, formData).then(
      () => null,
      (redirect: Error) => redirect,
    );
    const after = new Date();
    const tag = error?.message.split('/receipt/')[1];
    const donation = await fixture.client.donation.findUniqueOrThrow({ where: { tag } });
    expect(donation.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(donation.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    expect(donation.dueRemit.getTime()).toBeGreaterThan(before.getTime());
    // The tag shows the time in the donor's own timezone.
    expect(tag).toContain(formatTimestamp(donation.createdAt, 'Asia/Tokyo'));
  });
});
