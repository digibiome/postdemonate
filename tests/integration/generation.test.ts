import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { amountPicker, chooseCompanions, planMoments } from '@/domain/generation';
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

describe('generation plan', () => {
  const minute = 60_000;
  const plan = (seed: string, count: number) =>
    planMoments(seed, PERIOD_START, PERIOD_END, count).map(
      (moment) => (moment.getTime() - PERIOD_START.getTime()) / minute,
    );

  it('is the same for the same seed, and differs between seeds', () => {
    expect(plan('ACK-1', 200)).toEqual(plan('ACK-1', 200));
    expect(plan('ACK-1', 200)).not.toEqual(plan('ACK-2', 200));
    expect(plan('ACK-1', 0)).toEqual([]);
  });

  it('spreads moments over the period with a bounded variation per minute', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const moments = plan(`ACK-${seed}`, 180);
      expect(moments).toEqual(moments.toSorted((a, b) => a - b));
      expect(moments[0]).toBeGreaterThanOrEqual(0);
      expect(moments.at(-1)).toBeLessThan(60);
      const perMinute = Array.from({ length: 60 }, () => 0);
      for (const moment of moments) perMinute[Math.floor(moment)] += 1;
      // 3 a minute on average: varied, but never a burst.
      expect(Math.max(...perMinute)).toBeLessThanOrEqual(7);
      expect(new Set(perMinute).size).toBeGreaterThan(2);
      const halfway = moments.filter((moment) => moment < 30).length;
      expect(halfway).toBeGreaterThan(60);
      expect(halfway).toBeLessThan(120);
    }
  });

  it.each([
    { amounts: [8, 100, 500], shares: [0.8, 0.15, 0.05] },
    { amounts: [500, 8, 100], shares: [0.05, 0.8, 0.15] },
    { amounts: [2500], shares: [1] },
  ])('favours the smaller of any amounts: $amounts', ({ amounts, shares }) => {
    const counts = amounts.map(() => 0);
    for (let seed = 0; seed < 100; seed += 1) {
      const pick = amountPicker(`ACK-${seed}`, amounts);
      for (let index = 0; index < 200; index += 1) counts[amounts.indexOf(pick())] += 1;
    }
    counts.forEach((count, index) => expect(count / 20_000).toBeCloseTo(shares[index], 1));
  });

  it.each([
    { before: 5, after: 5, options: ['-1', '-1,1', '-2,-1', '1', '1,2'] },
    { before: 0, after: 2, options: ['1', '1,2'] },
    { before: 3, after: 0, options: ['-1', '-2,-1'] },
    { before: 1, after: 0, options: ['-1'] },
    { before: 0, after: 0, options: [''] },
  ])('chooses companions with $before before and $after after', ({ before, after, options }) => {
    const chosen = Array.from({ length: 300 }, (_, seed) =>
      chooseCompanions(`ACK-${seed}`, before, after).join(),
    );
    expect([...new Set(chosen)].toSorted()).toEqual(options);
    if (options.length > 2) {
      const pairs = chosen.filter((offsets) => offsets.includes(',')).length;
      expect(pairs / chosen.length).toBeCloseTo(2 / 3, 1);
    }
  });
});

describe.sequential('acknowledgement volume', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
    // The periods below start on the hour.
    await fixture.client.merchant.updateMany({ data: { acknowledgementFrequency: '0 * * * *' } });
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

  const isGenerated = ({ source }: { source: string }) => source === 'GENERATED';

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
    expect(await fill(tag)).toBe(200);

    const { donations, generationTargetCount } = await read(tag);
    expect(donations).toHaveLength(201);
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

  it('grows an open period as its hour passes, without changing earlier donations', async () => {
    const { tag } = await openPeriod('mcgyver', { target: 180 });
    let previous: string[] = [];
    for (const minutes of [1, 10, 30, 59]) {
      const now = new Date(PERIOD_START.getTime() + minutes * 60_000);
      await fill(tag, now);
      const generated = (await read(tag)).donations.filter(isGenerated);
      expect(generated.every(({ createdAt }) => createdAt <= now)).toBe(true);
      expect(generated.length).toBeGreaterThan(previous.length);
      expect(generated.length / minutes).toBeGreaterThanOrEqual(1);
      expect(generated.length / minutes).toBeLessThanOrEqual(6);
      const tags = generated.map((donation) => donation.tag);
      expect(tags.slice(0, previous.length)).toEqual(previous);
      previous = tags;
    }
    await fill(tag);
    expect((await read(tag)).donations.filter(isGenerated)).toHaveLength(180);
  });

  it('gives a period that opened late only its part of the hour', async () => {
    const { tag } = await openPeriod('mcgyver', { target: 180 });
    const createdAt = new Date('2027-05-01T02:50:00.000Z');
    await fixture.client.acknowledgement.update({ where: { tag }, data: { createdAt } });
    await fill(tag);
    const generated = (await read(tag)).donations.filter(isGenerated);
    expect(generated.length).toBeGreaterThan(10);
    expect(generated.length).toBeLessThan(60);
    expect(generated.every((donation) => donation.createdAt >= createdAt)).toBe(true);
  });

  it('reaches the target once when filled concurrently', async () => {
    const { tag } = await openPeriod('besco', { target: 50 });
    const created = await Promise.all(Array.from({ length: 5 }, () => fill(tag)));
    expect(created.toSorted((a, b) => b - a)).toEqual([50, 0, 0, 0, 0]);
    expect((await read(tag)).donations).toHaveLength(51);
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
    expect(await fill(tag)).toBe(20);
    expect(await read(tag)).toMatchObject({ count: 21, amount: 2100 });
  });

  /** Opens eight hourly periods in one remittance, with donors in the given ones. */
  async function openDay(key: string, donors: number[]) {
    const { client } = fixture;
    const { tag, partnershipId } = await openPeriod(key, { live: false });
    const { remittanceTag } = await read(tag);
    await client.acknowledgement.deleteMany({ where: { partnershipId } });
    const { pointId, amounts } = await client.demoJourney.findUniqueOrThrow({ where: { key } });
    const tags = Array.from(
      { length: 8 },
      (_, hour) => `ACK-DAY-${key}-${donors.join('')}-${hour}`,
    );
    for (const [hour, periodTag] of tags.entries()) {
      const createdAt = new Date(PERIOD_START.getTime() + hour * 3_600_000);
      const closedBy = new Date(createdAt.getTime() + 3_600_000);
      await client.acknowledgement.create({
        data: {
          tag: periodTag,
          partnershipId,
          remittanceTag,
          createdAt,
          closedBy,
          closedAt: closedBy,
          status: 'CLOSED',
          generationTargetCount: 20,
        },
      });
      if (!donors.includes(hour)) continue;
      await client.donation.create({
        data: {
          tag: `LIVE-${periodTag}`,
          partnershipId,
          pointId,
          amount: amounts[0],
          acknowledgementTag: periodTag,
          createdAt,
          dueRemit: closedBy,
          dueRelease: closedBy,
        },
      });
    }
    return tags;
  }

  async function busyHours(tags: string[]) {
    const busy: number[] = [];
    for (const [hour, tag] of tags.entries()) {
      const { donations, count } = await read(tag);
      const generated = donations.filter(isGenerated).length;
      if (generated === 0) continue;
      expect(generated).toBe(20);
      expect(count).toBe(donations.length);
      busy.push(hour);
    }
    return busy;
  }

  it('also fills one or two periods next to the donor in the same remittance', async () => {
    const tags = await openDay('besco', [4]);
    // Any period's report completes the whole group, and nothing is added the second time.
    expect(await fill(tags[0])).toBeGreaterThanOrEqual(40);
    expect(await fill(tags[4])).toBe(0);
    const busy = await busyHours(tags);
    expect(busy).toContain(4);
    expect([2, 3]).toContain(busy.length);
    expect(busy.at(-1)! - busy[0]).toBe(busy.length - 1);
  });

  it('fills every period with a donor, and companions only for the first', async () => {
    const tags = await openDay('besco', [2, 7]);
    await fill(tags[2]);
    const busy = await busyHours(tags);
    expect(busy).toContain(2);
    expect(busy).toContain(7);
    expect([3, 4]).toContain(busy.length);
    expect(busy).not.toContain(6);
  });

  it('fills an open period before its remittance is issued', async () => {
    const { client } = fixture;
    const { tag, partnershipId } = await openPeriod('besco');
    const { merchantId } = await client.partnership.findUniqueOrThrow({
      where: { id: partnershipId },
    });
    const issuedAt = new Date('2027-05-01T02:40:00.000Z');
    const { remittanceTag } = await read(tag);
    await client.remittance.update({ where: { tag: remittanceTag }, data: { closedBy: issuedAt } });
    const { body } = await fixture.rpc<{ jobId: string }>({
      action: 'discover',
      input: { type: 'issue-merchant-remittance', merchantId },
      scheduledAt: issuedAt.toISOString(),
      key: `issue-volume-${merchantId}`,
    });
    if (!body.ok) throw new Error(body.error);
    const { jobId } = body.result;
    await fixture.rpc({ action: 'prepare', jobId });
    await fixture.rpc({ action: 'execute', jobId });
    await fixture.rpc({ action: 'complete', jobId });

    const { donations, remittance } = await read(tag);
    expect(donations.length).toBeGreaterThan(5);
    expect(donations.length).toBeLessThan(21);
    expect(remittance).toMatchObject({ status: 'ISSUED', count: donations.length });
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
    expect(closed).toMatchObject({ status: 'CLOSED', count: 21, amount: 2100 });
    expect(closed.donations).toHaveLength(21);
    expect(closed.donations.every(({ createdAt }) => createdAt <= PERIOD_END)).toBe(true);
  });

  it('does not add to a period that is already full when it rotates', async () => {
    const { tag, partnershipId } = await openPeriod('airmalaysia');
    await fill(tag);
    await rotate(partnershipId);
    expect(await read(tag)).toMatchObject({ status: 'CLOSED', count: 21 });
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
    const { tag } = await openPeriod('melodies', { live: false, target: 600 });
    // Checkout uses the real clock, so the period must still be open by it.
    await fixture.client.acknowledgement.update({
      where: { tag },
      data: {
        createdAt: new Date(Date.now() - 3_600_000),
        closedBy: new Date(Date.now() + 3_600_000),
      },
    });
    await checkOut(new Date().toISOString());
    expect((await read(tag)).donations).toHaveLength(1);
    for (const callback of afterCallbacks) await callback();
    expect((await read(tag)).donations.length).toBeGreaterThan(1);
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
