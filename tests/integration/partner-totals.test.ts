import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getDetails as getCharity } from '@/services/charity';
import { getDetails as getMerchant } from '@/services/merchant';
import { makeDonation } from '@/tests/integration/donations';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('merchant and charity page totals', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  // Adds the figures up one donation at a time, to check the database's own totals against.
  async function expectMatchingTotals() {
    const donations = await fixture.client.donation.findMany({
      select: {
        amount: true,
        partnership: { select: { merchantId: true, campaign: { select: { charityId: true } } } },
      },
    });
    const totals = (matching: typeof donations) => ({
      donationCount: matching.length,
      donationTotal: matching.reduce((total, { amount }) => total + amount, 0),
    });

    const merchants = await fixture.client.merchant.findMany({ include: { partnerships: true } });
    expect(merchants.length).toBeGreaterThan(1);
    for (const { id, slug, partnerships } of merchants) {
      expect(await getMerchant(slug!)).toMatchObject({
        slug,
        campaignCount: partnerships.length,
        ...totals(donations.filter(({ partnership }) => partnership.merchantId === id)),
      });
    }

    const charities = await fixture.client.charity.findMany({ include: { campaigns: true } });
    expect(charities.length).toBeGreaterThan(1);
    for (const { id, slug, campaigns } of charities) {
      expect(await getCharity(slug!)).toMatchObject({
        slug,
        campaignCount: campaigns.length,
        ...totals(donations.filter(({ partnership }) => partnership.campaign.charityId === id)),
      });
    }
  }

  it('shows zero before anyone donates', async () => {
    await expectMatchingTotals();
  });

  it('counts and adds up only the donations of that merchant or charity', async () => {
    const journeys = await fixture.client.demoJourney.findMany({
      select: { partnershipId: true, pointId: true, amounts: true },
    });
    expect(new Set(journeys.map(({ partnershipId }) => partnershipId)).size).toBeGreaterThan(1);
    for (const { partnershipId, pointId, amounts } of journeys) {
      for (const amount of amounts) {
        await makeDonation(fixture.client, { partnershipId, pointId, amount });
      }
    }
    expect(await fixture.client.donation.count()).toBe(
      journeys.reduce((total, { amounts }) => total + amounts.length, 0),
    );
    await expectMatchingTotals();
  });

  it('returns nothing for an unknown merchant or charity', async () => {
    expect(await getMerchant('no-such-merchant')).toBeNull();
    expect(await getCharity('no-such-charity')).toBeNull();
  });
});
