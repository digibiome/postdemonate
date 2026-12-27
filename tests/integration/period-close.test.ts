import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as acknowledgements from '@/services/collection/acknowledgement';
import { createDonation } from '@/services/collection/donation';
import { ensureOpenRemittance } from '@/services/collection/remittance';
import { startDatabaseFixture } from '@/tests/integration/fixture';

// Lets a test act between finding the open period and recording the donation in it.
const { afterPeriodFound } = vi.hoisted(() => ({
  afterPeriodFound: vi.fn<(period: { tag: string }) => Promise<void>>(),
}));
vi.mock('@/services/collection/acknowledgement', async (importOriginal) => {
  const original = await importOriginal<typeof acknowledgements>();
  return {
    ...original,
    ensureOpenAcknowledgement: async (
      ...parameters: Parameters<typeof original.ensureOpenAcknowledgement>
    ) => {
      const period = await original.ensureOpenAcknowledgement(...parameters);
      await afterPeriodFound(period);
      return period;
    },
  };
});

const ROUNDS = 40;

describe.sequential('donations made while a period closes', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let journey: { partnershipId: number; pointId: number; amounts: number[] };
  let merchantId: number;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    const { partnership, ...besco } = await fixture.client.demoJourney.findUniqueOrThrow({
      where: { key: 'besco' },
      include: { partnership: true },
    });
    journey = besco;
    ({ merchantId } = partnership);
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  beforeEach(() => {
    afterPeriodFound.mockReset();
  });

  // Two donations of the same amount in the same millisecond would get the same tag.
  let lastDonation = 0;
  async function donate() {
    lastDonation = Math.max(Date.now(), lastDonation + 1);
    const { partnershipId, pointId, amounts } = journey;
    const result = await createDonation(
      {
        partnershipId,
        pointId,
        amount: amounts[0],
        timestamp: new Date(lastDonation),
      },
      fixture.client,
    );
    if (!result.ok) throw new Error(result.message);
    return result.data;
  }

  /** Ends the open remittance now, as the evening job does. */
  async function closeRemittance() {
    const timestamp = new Date();
    await fixture.client.remittance.updateMany({
      where: { merchantId, status: 'OPEN' },
      data: { closedBy: timestamp },
    });
    await ensureOpenRemittance(fixture.client, { merchantId, timestamp });
  }

  /** Every closed total must match its donations, and nothing may wait in a closed remittance. */
  async function expectBalancedBooks() {
    const remittances = await fixture.client.remittance.findMany({
      where: { merchantId, status: 'CLOSED' },
      include: { acknowledgements: { include: { donations: true } } },
    });
    for (const remittance of remittances) {
      const donations = remittance.acknowledgements.flatMap((period) => period.donations);
      expect(remittance.count, remittance.tag).toBe(donations.length);
      expect(remittance.amount, remittance.tag).toBe(donations.length * journey.amounts[0]);
      for (const period of remittance.acknowledgements) {
        if (period.status === 'OPEN') expect(period.donations, period.tag).toHaveLength(0);
        else expect(period.count, period.tag).toBe(period.donations.length);
      }
    }
    return remittances;
  }

  it('bills a donation in the next remittance when its own closes before it is recorded', async () => {
    let closedPeriod = '';
    afterPeriodFound.mockImplementationOnce(async ({ tag }) => {
      closedPeriod = tag;
      await closeRemittance();
    });
    const { acknowledgementTag } = await donate();

    expect(closedPeriod).not.toBe('');
    expect(acknowledgementTag).not.toBe(closedPeriod);
    const period = await fixture.client.acknowledgement.findUniqueOrThrow({
      where: { tag: acknowledgementTag },
      include: { remittance: true },
    });
    expect(period).toMatchObject({ status: 'OPEN', remittance: { status: 'OPEN' } });
    await expectBalancedBooks();
  });

  it('counts a donation in the next period when only its acknowledgement closes', async () => {
    let closedPeriod = '';
    afterPeriodFound.mockImplementationOnce(async ({ tag }) => {
      closedPeriod = tag;
      await fixture.client.acknowledgement.update({
        where: { tag },
        data: { closedBy: new Date() },
      });
      await acknowledgements.ensureOpenAcknowledgement(fixture.client, {
        partnershipId: journey.partnershipId,
      });
    });
    const { acknowledgementTag } = await donate();

    expect(acknowledgementTag).not.toBe(closedPeriod);
    const closed = await fixture.client.acknowledgement.findUniqueOrThrow({
      where: { tag: closedPeriod },
      include: { donations: true },
    });
    expect(closed).toMatchObject({ status: 'CLOSED', count: closed.donations.length });
  });

  it('replaces an empty period that opened in a remittance as it closed', async () => {
    const { client } = fixture;
    const { partnershipId } = journey;
    const { tag, remittanceTag } = await acknowledgements.ensureOpenAcknowledgement(client, {
      partnershipId,
    });
    await closeRemittance();
    await client.acknowledgement.update({
      where: { tag },
      data: { status: 'OPEN', closedAt: null, closedBy: new Date(Date.now() + 3_600_000) },
    });

    const { acknowledgementTag } = await donate();
    const period = await client.acknowledgement.findUniqueOrThrow({
      where: { tag: acknowledgementTag },
    });
    expect(period.remittanceTag).not.toBe(remittanceTag);
    expect(await client.acknowledgement.findUniqueOrThrow({ where: { tag } })).toMatchObject({
      status: 'CLOSED',
    });
    await expectBalancedBooks();
  });

  it(`keeps the books balanced over ${ROUNDS} closes with donations arriving`, async () => {
    const tags: string[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      tags.push((await donate()).tag);
      const [first, second] = await Promise.all([
        donate(),
        new Promise((resolve) => setTimeout(resolve, round % 10)).then(donate),
        new Promise((resolve) => setTimeout(resolve, round % 20)).then(closeRemittance),
      ]);
      tags.push(first.tag, second.tag);
    }
    await closeRemittance();

    const remittances = await expectBalancedBooks();
    const billed = remittances.flatMap(({ acknowledgements: periods }) =>
      periods.flatMap(({ donations }) => donations.map(({ tag }) => tag)),
    );
    expect(billed).toEqual(expect.arrayContaining(tags));
  }, 60_000);

  it('closes every extra open acknowledgement, with or without donations', async () => {
    const { client } = fixture;
    const { partnershipId, pointId, amounts } = journey;
    const latest = await acknowledgements.ensureOpenAcknowledgement(client, { partnershipId });
    const createdAt = new Date(latest.createdAt.getTime() - 60_000);
    for (const tag of ['ACK-EXTRA-EMPTY', 'ACK-EXTRA-DONATED']) {
      await client.acknowledgement.create({
        data: {
          tag,
          partnershipId,
          remittanceTag: latest.remittanceTag,
          createdAt,
          closedBy: latest.closedBy,
        },
      });
    }
    await client.donation.create({
      data: {
        tag: 'DON-EXTRA',
        partnershipId,
        pointId,
        amount: amounts[0],
        acknowledgementTag: 'ACK-EXTRA-DONATED',
        dueRemit: latest.closedBy,
        dueRelease: latest.closedBy,
      },
    });

    const kept = await acknowledgements.ensureOpenAcknowledgement(client, { partnershipId });
    expect(kept.tag).toBe(latest.tag);
    const extra = await client.acknowledgement.findMany({
      where: { tag: { startsWith: 'ACK-EXTRA' } },
      orderBy: { tag: 'asc' },
    });
    const superseded = { status: 'CLOSED', closeReason: 'SUPERSEDED' };
    expect(extra).toMatchObject([
      { ...superseded, tag: 'ACK-EXTRA-DONATED', count: 1, amount: amounts[0] },
      { ...superseded, tag: 'ACK-EXTRA-EMPTY', count: 0, amount: 0 },
    ]);
  });
});
