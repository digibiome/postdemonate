import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { handleDonate } from '@/actions/collection/donation';
import { describeDonationFailure } from '@/actions/collection/errors';
import { Prisma } from '@/database/resources/client';
import { DonationErrorCode } from '@/domain/errors/donation';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { PartnershipErrorCode } from '@/domain/errors/partnership';
import { formatTimestamp } from '@/domain/tags';
import { createDonation } from '@/services/collection/donation';
import { resolveDemoDonationTarget } from '@/services/demo';
import { isUniqueConflict } from '@/system/guards/prisma';
import { makeDonation } from '@/tests/integration/donations';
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
    const journeys = await fixture.client.demoJourney.findMany({
      include: { partnership: true, point: { include: { site: true } } },
    });

    expect(journeys).toHaveLength(5);
    expect(
      journeys.every(({ partnership, point }) => partnership.merchantId === point.site.merchantId),
    ).toBe(true);
    expect(new Set(journeys.map(({ key }) => key))).toEqual(
      new Set(['mcgyver', 'besco', 'melodies', 'airmalaysia', 'chris']),
    );
  });

  it('finds the shop and checkout of every demo, and refuses a demo that mixes two shops', async () => {
    const { client } = fixture;
    const journeys = await client.demoJourney.findMany({ orderBy: { position: 'asc' } });
    for (const { key, partnershipId, pointId } of journeys) {
      expect(await resolveDemoDonationTarget(key, client)).toEqual({
        partnershipId,
        pointId,
        currency: 'MYR',
      });
    }
    await expect(resolveDemoDonationTarget('missing-demo', client)).rejects.toThrow(
      'does not exist',
    );

    const [{ key, pointId }, other] = journeys;
    const setPoint = (id: number) =>
      client.demoJourney.update({ where: { key }, data: { pointId: id } });
    await setPoint(other.pointId);
    try {
      await expect(resolveDemoDonationTarget(key, client)).rejects.toThrow('different merchants');
    } finally {
      await setPoint(pointId);
    }
  });

  it('creates one traceable donation for every demo through the active collection service', async () => {
    const { client } = fixture;
    const journeys = await client.demoJourney.findMany({ orderBy: { position: 'asc' } });
    const tags: string[] = [];
    for (const [index, { partnershipId, pointId, currency, amounts }] of journeys.entries()) {
      const { tag } = await makeDonation(client, {
        partnershipId,
        pointId,
        currency,
        amount: amounts[0],
        timezone: 'Asia/Kuala_Lumpur',
        timestamp: new Date(`2027-03-01T00:0${index}:00.000Z`),
      });
      tags.push(tag);
    }

    const donations = await client.donation.findMany({ where: { tag: { in: tags } } });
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
      journeys = await fixture.client.demoJourney.findMany({ orderBy: { position: 'asc' } });
    });

    async function attemptDonation(data: {
      partnershipId: number;
      pointId: number;
      timestamp: string;
      amount?: number;
    }) {
      const { timestamp, ...rest } = data;
      const attempt = createDonation(
        {
          currency: 'MYR',
          amount: 100,
          timezone: 'Asia/Kuala_Lumpur',
          timestamp: new Date(timestamp),
          ...rest,
        },
        fixture.client,
      );
      return await attempt.then((data) => ({ ok: true as const, data }), describeDonationFailure);
    }

    async function countDonations() {
      return await fixture.client.donation.count();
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
      const collision = (modelName: string) =>
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'test',
          meta: { modelName },
        });
      expect(isUniqueConflict(collision('Donation'), 'Donation')).toBe(true);
      expect(isUniqueConflict(collision('Acknowledgement'), 'Donation')).toBe(false);
      expect(describeDonationFailure(collision('Acknowledgement'))).toMatchObject({
        ok: false,
        errorCode: 'UNKNOWN_ERROR',
      });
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
