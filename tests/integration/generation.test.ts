import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { handleDonate } from '@/actions/collection/donation';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { createDonationWithClient } from '@/services/collection/donation';
import { ensureAcknowledgementVolume, fillAcknowledgement } from '@/services/collection/generation';
import { startDatabaseFixture } from '@/tests/integration/fixture';

const { afterCallbacks } = vi.hoisted(() => ({
  afterCallbacks: [] as (() => Promise<void>)[],
}));

// The checkout action needs a request context that Vitest does not provide.
vi.mock('next/server', () => ({
  after: (callback: () => Promise<void>) => afterCallbacks.push(callback),
  connection: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock('@/services/account/session/server', () => ({ ensureSession: vi.fn() }));
vi.mock('@/system/scheduling/scheduler', () => ({ ensureScheduler: vi.fn() }));

const PERIOD_START = new Date('2027-05-01T02:00:00.000Z');
const PERIOD_END = new Date('2027-05-01T03:00:00.000Z');
const AFTER_PERIOD = new Date('2027-05-01T04:00:00.000Z');

describe.sequential('acknowledgement volume', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  /** Clears the partnership's history, then opens a one-hour period, with a donor unless told not to. */
  async function openPeriod(key: string, { live = true, target = 20 } = {}) {
    const { client } = fixture;
    const journey = await client.demoJourney.findUniqueOrThrow({
      where: { key },
      include: { partnership: true },
    });
    const { partnershipId, pointId, currency, amounts } = journey;
    const { merchantId } = journey.partnership;
    await client.donation.deleteMany({ where: { partnershipId } });
    await client.acknowledgement.deleteMany({ where: { partnershipId } });
    await client.remittance.deleteMany({ where: { merchantId } });

    const { tag } = await ensureOpenAcknowledgement(client, { partnershipId });
    await client.remittance.updateMany({
      where: { merchantId },
      data: { createdAt: PERIOD_START, closedBy: new Date('2027-05-02T00:00:00.000Z') },
    });
    let liveTag: string | undefined;
    if (live) {
      const result = await createDonationWithClient(client, {
        partnershipId,
        pointId,
        currency,
        amount: amounts[0],
        timestamp: new Date('2027-05-01T02:30:00.000Z'),
      });
      if (!result.ok) throw new Error(result.message);
      expect(result.data.acknowledgementTag).toBe(tag);
      liveTag = result.data.tag;
    }
    await client.acknowledgement.update({
      where: { tag },
      data: { createdAt: PERIOD_START, closedBy: PERIOD_END, generationTargetCount: target },
    });
    return { tag, liveTag, partnershipId };
  }

  async function read(tag: string) {
    return await fixture.client.acknowledgement.findUniqueOrThrow({
      where: { tag },
      include: { donations: { orderBy: { createdAt: 'asc' } }, remittance: true },
    });
  }

  const fill = (tag: string, now = AFTER_PERIOD) =>
    ensureAcknowledgementVolume({ client: fixture.client, tag, trigger: 'report-view', now });

  it('stores the amounts and volume range of every journey', async () => {
    const journeys = await fixture.client.demoJourney.findMany({
      orderBy: { position: 'asc' },
      select: { key: true, amounts: true, generationMinCount: true, generationMaxCount: true },
    });
    expect(journeys.map((journey) => Object.values(journey))).toEqual([
      ['mcgyver', [8, 100, 500], 175, 230],
      ['besco', [100], 10, 300],
      ['melodies', [7500], 3, 10],
      ['airmalaysia', [771], 0, 230],
      ['chris', [2500], 3, 10],
    ]);
  });

  it('draws a target within the journey range when an acknowledgement opens', async () => {
    const { client } = fixture;
    for (const journey of await client.demoJourney.findMany()) {
      const opened = await ensureOpenAcknowledgement(client, {
        partnershipId: journey.partnershipId,
      });
      expect(opened.generationTargetCount).toBeGreaterThanOrEqual(journey.generationMinCount);
      expect(opened.generationTargetCount).toBeLessThanOrEqual(journey.generationMaxCount);
      const again = await ensureOpenAcknowledgement(client, {
        partnershipId: journey.partnershipId,
      });
      expect(again).toMatchObject({
        tag: opened.tag,
        generationTargetCount: opened.generationTargetCount,
      });
    }
  });

  it('fills the period with marked, valid donations and then stops', async () => {
    const { tag, liveTag, partnershipId } = await openPeriod('mcgyver', { target: 200 });
    expect(await fill(tag)).toBe(199);

    const { donations, generationTargetCount } = await read(tag);
    expect(donations).toHaveLength(200);
    expect(donations.filter(({ source }) => source === 'LIVE').map((d) => d.tag)).toEqual([
      liveTag,
    ]);
    const generated = donations.filter(({ source }) => source === 'GENERATED');
    expect(new Set(generated.map(({ amount }) => amount))).toEqual(new Set([8, 100, 500]));
    const live = donations.find((donation) => donation.tag === liveTag)!;
    for (const donation of generated) {
      expect(donation.createdAt.getTime()).toBeGreaterThanOrEqual(PERIOD_START.getTime());
      expect(donation.createdAt.getTime()).toBeLessThanOrEqual(PERIOD_END.getTime());
      expect(donation).toMatchObject({
        partnershipId,
        pointId: live.pointId,
        currency: live.currency,
        status: 'ACKNOWLEDGED',
        dueRemit: live.dueRemit,
        dueRelease: live.dueRelease,
      });
      // Everything before the amount identifies the partner, which the live donation shares.
      expect(donation.tag.split('-').slice(0, 7)).toEqual(live.tag.split('-').slice(0, 7));
    }

    expect(await fill(tag)).toBe(0);
    expect((await read(tag)).generationTargetCount).toBe(generationTargetCount);
  });

  it('does not generate donations in the future of an open period', async () => {
    const now = new Date('2027-05-01T02:10:00.000Z');
    const { tag, liveTag } = await openPeriod('besco');
    expect(await fill(tag, now)).toBe(19);
    for (const donation of (await read(tag)).donations) {
      if (donation.tag !== liveTag) expect(donation.createdAt <= now).toBe(true);
    }
  });

  it('reaches the target once when filled concurrently', async () => {
    const { tag } = await openPeriod('besco', { target: 50 });
    const created = await Promise.all(Array.from({ length: 5 }, () => fill(tag)));
    expect(created.toSorted((a, b) => b - a)).toEqual([49, 0, 0, 0, 0]);
    expect((await read(tag)).donations).toHaveLength(50);
  });

  it('leaves alone periods without a donor, without a target, or that do not exist', async () => {
    const empty = await openPeriod('besco', { live: false });
    expect(await fill(empty.tag)).toBe(0);

    const { tag } = await openPeriod('besco');
    await fixture.client.acknowledgement.update({
      where: { tag },
      data: { generationTargetCount: null },
    });
    expect(await fill(tag)).toBe(0);
    expect(await fill('ACK-MISSING')).toBe(0);
  });

  it('refreshes a closed period, unless its remittance amount is already fixed', async () => {
    const { client } = fixture;
    const { tag } = await openPeriod('besco');
    await client.acknowledgement.update({
      where: { tag },
      data: { status: 'CLOSED', closedAt: PERIOD_END, count: 1, amount: 100 },
    });
    const { remittanceTag } = await read(tag);
    await client.remittance.update({ where: { tag: remittanceTag }, data: { status: 'ISSUED' } });
    expect(await fill(tag)).toBe(0);

    await client.remittance.update({ where: { tag: remittanceTag }, data: { status: 'OPEN' } });
    expect(await fill(tag)).toBe(19);
    expect(await read(tag)).toMatchObject({ count: 20, amount: 2000 });
  });

  async function rotate(partnershipId: number) {
    const { body } = await fixture.rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'rotate-acknowledgement', partnershipId },
      scheduledAt: PERIOD_END.toISOString(),
      key: `ack-volume-${partnershipId}`,
    });
    if (!body.ok) throw new Error(body.error);
    const { jobId } = body.result;
    await fixture.rpc({ action: 'prepare', jobId });
    await fixture.rpc({ action: 'execute', jobId, repeat: 2 });
    await fixture.rpc({ action: 'complete', jobId });
    return await fixture.client.acknowledgement.findUniqueOrThrow({
      where: { scheduledJobId: jobId },
      include: { donations: true },
    });
  }

  it('fills the closing period during rotation, and not the new one', async () => {
    const { tag, partnershipId } = await openPeriod('besco');
    const next = await rotate(partnershipId);
    expect(next.tag).not.toBe(tag);
    expect(next.donations).toHaveLength(0);
    expect(next.generationTargetCount).not.toBeNull();

    const closed = await read(tag);
    expect(closed).toMatchObject({ status: 'CLOSED', count: 20, amount: 2000 });
    expect(closed.donations).toHaveLength(20);
    expect(closed.donations.every(({ createdAt }) => createdAt <= PERIOD_END)).toBe(true);
  });

  it('does not add to a period that is already full when it rotates', async () => {
    const { tag, partnershipId } = await openPeriod('airmalaysia');
    await fill(tag);
    await rotate(partnershipId);
    expect(await read(tag)).toMatchObject({ status: 'CLOSED', count: 20 });
  });

  async function checkOut(timestamp: string) {
    const formData = new FormData();
    formData.set('demoKey', 'melodies');
    formData.set('amount', '7500');
    formData.set('timestamp', timestamp);
    formData.set('timezone', 'Asia/Kuala_Lumpur');
    afterCallbacks.length = 0;
    await expect(handleDonate(undefined, formData)).rejects.toThrow(
      /^REDIRECT \/melodies\/receipt\//,
    );
  }

  it('fills the period after checkout has already sent the donor to the receipt', async () => {
    const { tag } = await openPeriod('melodies', { live: false, target: 8 });
    // Checkout uses the real clock, so the period must still be open by it.
    await fixture.client.acknowledgement.update({
      where: { tag },
      data: {
        createdAt: new Date(Date.now() - 60_000),
        closedBy: new Date(Date.now() + 3_600_000),
      },
    });
    await checkOut(new Date().toISOString());
    expect((await read(tag)).donations).toHaveLength(1);
    for (const callback of afterCallbacks) await callback();
    expect((await read(tag)).donations).toHaveLength(8);
  });

  it('logs a failed fill without failing its caller', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const client = {
      $transaction: async () => {
        throw new Error('database unavailable');
      },
    } as unknown as typeof fixture.client;
    await expect(
      fillAcknowledgement({ client, tag: 'ACK-ANY', trigger: 'post-donation' }),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(
      'Failed to fill acknowledgement',
      expect.objectContaining({ trigger: 'post-donation' }),
    );
    error.mockRestore();
  });
});
