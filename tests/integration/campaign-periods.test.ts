import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AcknowledgementStatus,
  DonationStatus,
  ScheduledJobStatus,
} from '@/database/resources/enums';
import { addMonths, campaignPeriodAt, donationRemovalCutoff } from '@/domain/campaign';
import { getAllOverviews, getDetails, getFeaturedOverview } from '@/services/campaign';
import { previewOldDonationRemoval, removeOldDonations } from '@/services/campaigns/cleanup';
import { renewEndedCampaigns } from '@/services/campaigns/renewal';
import { keepCampaignsCurrent } from '@/services/campaigns/upkeep';
import {
  getDetails as getCharity,
  getFeaturedOverview as featuredCharity,
} from '@/services/charity';
import { getLedgerPage, getTrusteeAccount } from '@/services/ledger';
import {
  getDetails as getMerchant,
  getFeaturedOverview as featuredMerchant,
} from '@/services/merchant';
import { startDatabaseFixture } from '@/tests/integration/fixture';

const date = (value: string) => new Date(value);
const SEEDED = {
  launchedAt: date('2026-06-21T22:44:11.847Z'),
  endedAt: date('2026-09-21T22:44:11.844Z'),
};

describe('campaign periods', () => {
  it('starts each period when the last one ended', () => {
    expect(campaignPeriodAt(SEEDED, date('2026-09-21T22:44:11.843Z'))).toEqual(SEEDED);
    expect(campaignPeriodAt(SEEDED, SEEDED.endedAt)).toEqual({
      launchedAt: SEEDED.endedAt,
      endedAt: date('2026-12-21T22:44:11.844Z'),
    });
  });

  it('skips the periods that passed while nothing renewed the campaign', () => {
    expect(campaignPeriodAt(SEEDED, date('2026-12-27T04:00:00Z'))).toEqual({
      launchedAt: date('2026-12-21T22:44:11.844Z'),
      endedAt: date('2027-03-21T22:44:11.844Z'),
    });
  });

  it('ends on the last day of a shorter month', () => {
    expect(addMonths(date('2026-11-30T10:00:00Z'), 3)).toEqual(date('2027-02-28T10:00:00Z'));
    expect(addMonths(date('2027-01-31T10:00:00Z'), -2)).toEqual(date('2026-11-30T10:00:00Z'));
  });

  it('removes nothing from the first renewed period before 21 March 2028', () => {
    const cutoffAt = (at: string) => donationRemovalCutoff(campaignPeriodAt(SEEDED, date(at)));
    const firstPeriod = date('2026-12-21T22:44:11.844Z');
    expect(cutoffAt('2028-03-21T22:44:11.843Z')).toEqual(firstPeriod);
    expect(cutoffAt('2028-03-21T22:44:11.844Z')).toEqual(date('2027-03-21T22:44:11.844Z'));
  });
});

describe.sequential('campaign upkeep', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await fixture?.dispose();
  });

  const REMOVAL_DAY = date('2028-03-22T00:00:00Z');
  const CUTOFF = date('2027-03-21T22:44:11.844Z');

  /** Makes one report per entry for a journey, each holding one donation. */
  async function donate(key: string, closed: { at: string; status?: DonationStatus }[]) {
    const { client, rpc } = fixture;
    const { partnershipId, pointId, amounts } = await client.demoJourney.findUniqueOrThrow({
      where: { key },
    });
    const tags = [];
    for (const { at, status = DonationStatus.RELEASED } of closed) {
      const timestamp = new Date(date(at).getTime() - 60_000);
      const { body } = await rpc<{ data: { tag: string; acknowledgementTag: string } }>({
        action: 'createDonation',
        data: { partnershipId, pointId, amount: amounts[0], timestamp },
      });
      if (!body.ok) throw new Error(body.error);
      const { tag, acknowledgementTag } = body.result.data;
      await client.donation.update({ where: { tag }, data: { status } });
      await client.acknowledgement.update({
        where: { tag: acknowledgementTag },
        data: { status: AcknowledgementStatus.CLOSED, closedAt: date(at) },
      });
      tags.push(tag);
    }
    return { tags, amount: amounts[0] };
  }

  it('renews ended campaigns once and leaves running ones alone', async () => {
    const { client } = fixture;
    const running = await client.campaign.findFirstOrThrow({ where: { slug: 'gala' } });
    await client.campaign.update({
      where: { id: running.id },
      data: { endedAt: date('2027-05-01T00:00:00Z') },
    });
    const at = date('2026-12-27T04:00:00Z');
    const total = await client.campaign.count();

    const counts = await Promise.all([
      renewEndedCampaigns(client, at),
      renewEndedCampaigns(client, at),
    ]);
    expect(counts[0] + counts[1]).toBe(total - 1);
    expect(await renewEndedCampaigns(client, at)).toBe(0);
    expect(await getDetails('books')).toMatchObject({
      launchedAt: date('2026-12-21T22:44:11.844Z'),
      endedAt: date('2027-03-21T22:44:11.844Z'),
    });
    expect(await getDetails('gala')).toMatchObject({ launchedAt: running.launchedAt });
  });

  it('counts a campaign by period, and merchants and charities for all time', async () => {
    const { client } = fixture;
    await renewEndedCampaigns(client, date('2026-12-27T04:00:00Z'));
    const { amount } = await donate('mcgyver', [
      { at: '2026-12-01T00:00:00Z' },
      { at: '2026-12-26T00:00:00Z' },
      { at: '2026-12-26T01:00:00Z' },
    ]);

    const period = { donationCount: 2, donationTotal: 2 * amount };
    expect(await getDetails('books')).toMatchObject(period);
    expect(await getFeaturedOverview()).toMatchObject({ slug: 'books', ...period });
    expect((await getAllOverviews()).find(({ slug }) => slug === 'books')).toMatchObject(period);
    expect((await getAllOverviews()).find(({ slug }) => slug === 'gala')).toMatchObject({
      donationCount: 0,
      donationTotal: 0,
    });

    const allTime = { donationCount: 3, donationTotal: 3 * amount };
    expect(await featuredMerchant()).toMatchObject({ slug: 'mcgyver', ...allTime });
    expect(await featuredCharity()).toMatchObject({ slug: 'learning', ...allTime });
    expect(await getMerchant('mcgyver')).toMatchObject(allTime);

    await renewEndedCampaigns(client, date('2027-03-22T00:00:00Z'));
    expect(await getDetails('books')).toMatchObject({ donationCount: 0, donationTotal: 0 });
    expect(await getMerchant('mcgyver')).toMatchObject(allTime);
  });

  it('removes only finished, unfollowed donations from before the cutoff', async () => {
    const { client } = fixture;
    const { tags, amount } = await donate('mcgyver', [
      { at: '2027-01-05T00:00:00Z' }, // removed
      { at: '2027-01-06T00:00:00Z' }, // followed
      { at: '2027-01-07T00:00:00Z', status: DonationStatus.REMITTED }, // not at the charity yet
      { at: CUTOFF.toISOString() }, // removed: closed exactly when the period ended
      { at: new Date(CUTOFF.getTime() + 1).toISOString() }, // next period
    ]);
    const user = await client.user.create({
      data: {
        id: 'follower',
        name: 'Follower',
        email: 'follower@example.com',
        emailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
    await client.tracking.create({ data: { userId: user.id, donationTag: tags[1] } });
    const account = await getTrusteeAccount();
    const before = {
      merchant: await getMerchant('mcgyver'),
      charity: await getCharity('learning'),
      ledger: await getLedgerPage(account!.id, 1),
      remittances: await client.remittance.findMany({ orderBy: { id: 'asc' } }),
    };
    expect(before.merchant).toMatchObject({ donationCount: 5, donationTotal: 5 * amount });

    const { campaigns } = await previewOldDonationRemoval(client, REMOVAL_DAY);
    expect(campaigns.find(({ campaign }) => campaign === 'books')).toMatchObject({
      cutoff: CUTOFF,
      reports: 2,
      donations: 2,
      amount: 2 * amount,
      madeByPeople: 2,
      keptWithTheirReport: 2,
      followed: 1,
      unfinished: 1,
    });
    expect(await client.donation.count()).toBe(5);

    await renewEndedCampaigns(client, new Date(date('2028-03-21T22:44:11.843Z')));
    expect(await removeOldDonations(client)).toMatchObject({ reports: 0, donations: 0 });

    await renewEndedCampaigns(client, REMOVAL_DAY);
    expect(await removeOldDonations(client)).toMatchObject({ reports: 2, donations: 2 });
    const left = await client.donation.findMany({ orderBy: { id: 'asc' }, select: { tag: true } });
    expect(left.map(({ tag }) => tag)).toEqual([tags[1], tags[2], tags[4]]);

    expect({
      merchant: await getMerchant('mcgyver'),
      charity: await getCharity('learning'),
      ledger: await getLedgerPage(account!.id, 1),
      remittances: await client.remittance.findMany({ orderBy: { id: 'asc' } }),
    }).toEqual(before);
    expect(await removeOldDonations(client)).toMatchObject({ reports: 0, donations: 0 });
  });

  it('counts removed donations once when two runs overlap', async () => {
    const { client } = fixture;
    const { amount } = await donate('besco', [
      { at: '2027-01-05T00:00:00Z' },
      { at: '2027-01-06T00:00:00Z' },
    ]);
    await renewEndedCampaigns(client, REMOVAL_DAY);
    await Promise.allSettled([removeOldDonations(client), removeOldDonations(client)]);
    expect(await client.donation.count()).toBe(0);
    expect(await getMerchant('verdant')).toMatchObject({
      donationCount: 2,
      donationTotal: 2 * amount,
    });
  });

  it('removes finished job records from before the cutoff', async () => {
    const { client } = fixture;
    const job = (id: string, scheduledAt: Date, status: ScheduledJobStatus) => ({
      id,
      type: 'ACKNOWLEDGEMENT_ROTATION' as const,
      entityKey: '1',
      scheduledAt,
      status,
      inputJson: '{}',
    });
    await client.scheduledJobRun.createMany({
      data: [
        job('old', date('2027-01-05T00:00:00Z'), 'COMPLETED'),
        job('old-unfinished', date('2027-01-06T00:00:00Z'), 'RUNNING'),
        job('recent', date('2027-04-05T00:00:00Z'), 'COMPLETED'),
      ],
    });
    await keepCampaignsCurrent(client, REMOVAL_DAY);
    const left = await client.scheduledJobRun.findMany({ orderBy: { id: 'asc' } });
    expect(left.map(({ id }) => id)).toEqual(['old-unfinished', 'recent']);
  });

  it('never fails the scheduler minute it runs in', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = {
      campaign: { findMany: () => Promise.reject(new Error('database went away')) },
    } as never;
    await expect(keepCampaignsCurrent(broken, REMOVAL_DAY)).resolves.toBeUndefined();
    expect(logged).toHaveBeenCalledOnce();
  });
});
