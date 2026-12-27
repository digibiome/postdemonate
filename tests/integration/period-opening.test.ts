import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PrismaClient } from '@/database/resources/client';
import type { Transaction } from '@/libraries/prisma';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgement';
import { createDonationWithClient } from '@/services/collection/donation';
import { ensureOpenRemittance } from '@/services/collection/remittance';
import { runJobPhase } from '@/system/scheduling/phases';
import { loadDemo } from '@/tests/integration/demos';
import { makeDonation } from '@/tests/integration/donations';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import { interruptAt } from '@/tests/integration/interruptions';
import { prepareJobPlan, readJob, runPhases, scheduleJob } from '@/tests/integration/jobs';
import { createClosedRemittance } from '@/tests/integration/remittances';

const ATTEMPTS = 6;

describe.sequential('opening, closing and issuing periods', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let demo: Awaited<ReturnType<typeof loadDemo>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
    demo = await loadDemo(fixture.client, 'mcgyver');
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  const atOnce = <T>(work: (index: number) => Promise<T>) =>
    Promise.all(Array.from({ length: ATTEMPTS }, (_, index) => work(index)));

  async function readPeriods() {
    const { client } = fixture;
    const { merchantId, partnershipId } = demo;
    const [acknowledgements, remittances] = await Promise.all([
      client.acknowledgement.findMany({
        where: { partnershipId },
        orderBy: { id: 'asc' },
        select: { tag: true, status: true, remittanceTag: true, count: true },
      }),
      client.remittance.findMany({
        where: { merchantId },
        orderBy: { id: 'asc' },
        select: { tag: true, status: true, count: true },
      }),
    ]);
    return { acknowledgements, remittances };
  }

  /** Ends the open periods now, so that the next call has to close them and open new ones. */
  async function endPeriods() {
    const ended = { data: { closedBy: new Date(Date.now() - 1_000) } };
    await fixture.client.acknowledgement.updateMany({ where: { status: 'OPEN' }, ...ended });
    await fixture.client.remittance.updateMany({ where: { status: 'OPEN' }, ...ended });
  }

  const donation = (index = 0) => ({
    partnershipId: demo.partnershipId,
    pointId: demo.pointId,
    amount: 500,
    timestamp: new Date(Date.UTC(2027, 0, 1) + index),
  });

  it('gives everyone the same period when several open it at once', async () => {
    const { client } = fixture;
    const { partnershipId } = demo;
    for (let round = 1; round <= 5; round += 1) {
      // Half of them as a job that rotates, half as a donation that finds the period ended.
      const opened = await atOnce((index) =>
        ensureOpenAcknowledgement(
          client,
          index % 2 === 0
            ? { partnershipId, scheduledJobId: `opening-${round}-${index}` }
            : { partnershipId, scheduled: false },
        ),
      );
      expect(new Set(opened.map(({ tag }) => tag)).size).toBe(1);
      const { acknowledgements, remittances } = await readPeriods();
      expect(acknowledgements.map(({ status }) => status)).toEqual([
        ...Array(round - 1).fill('CLOSED'),
        'OPEN',
      ]);
      expect(remittances.map(({ status }) => status)).toEqual([
        ...Array(round - 1).fill('CLOSED'),
        'OPEN',
      ]);
      await endPeriods();
    }
  });

  it('opens one remittance for several at once', async () => {
    const { client } = fixture;
    const { merchantId } = demo;
    const opened = await atOnce((index) =>
      ensureOpenRemittance(client, { merchantId, scheduledJobId: `opening-${index}` }),
    );
    expect(new Set(opened.map(({ tag }) => tag)).size).toBe(1);
    expect((await readPeriods()).remittances).toHaveLength(1);
  });

  it('records donations made at once in one new period', async () => {
    const { client } = fixture;
    const donated = await atOnce((index) => makeDonation(client, donation(index)));
    expect(new Set(donated.map(({ acknowledgementTag }) => acknowledgementTag)).size).toBe(1);
    const { acknowledgements, remittances } = await readPeriods();
    expect(acknowledgements).toHaveLength(1);
    expect(remittances).toHaveLength(1);
    expect(await client.donation.count()).toBe(ATTEMPTS);
  });

  it('changes nothing when it stops between closing the old period and opening the next', async () => {
    const { client } = fixture;
    const { partnershipId } = demo;
    await makeDonation(client, donation());
    await endPeriods();
    const before = await readPeriods();

    await interruptAt(client, { table: 'Acknowledgement', on: 'INSERT' }, () =>
      expect(ensureOpenAcknowledgement(client, { partnershipId })).rejects.toThrow('interrupted'),
    );
    expect(await readPeriods()).toEqual(before);

    await ensureOpenAcknowledgement(client, { partnershipId });
    expect(await readPeriods()).toMatchObject({
      acknowledgements: [{ status: 'CLOSED', count: 1 }, { status: 'OPEN' }],
      remittances: [{ status: 'CLOSED', count: 1 }, { status: 'OPEN' }],
    });
  });

  it('leaves an empty period for the next donation when it stops before recording one', async () => {
    const { client } = fixture;
    await interruptAt(client, { table: 'Donation', on: 'INSERT' }, async () => {
      expect(await createDonationWithClient(client, donation())).toMatchObject({ ok: false });
    });
    const before = await readPeriods();
    expect(before).toMatchObject({
      acknowledgements: [{ status: 'OPEN' }],
      remittances: [{ status: 'OPEN' }],
    });
    const { acknowledgementTag } = await makeDonation(client, donation());
    expect(acknowledgementTag).toBe(before.acknowledgements[0].tag);
    expect(await readPeriods()).toEqual(before);
  });

  it('issues nothing when it stops after replacing the remittances it bills', async () => {
    const { client } = fixture;
    const scheduledAt = new Date('2036-03-01T11:00:00.000Z');
    for (const [minutes, tag] of [
      [2, 'REM-KUL-MCG-8300001-V0'],
      [1, 'REM-KUL-MCG-8300002-V0'],
    ] as const) {
      const createdAt = new Date(scheduledAt.getTime() - minutes * 60_000);
      const situation = { tag, journey: 'mcgyver', amount: 300, createdAt, dueBy: scheduledAt };
      await createClosedRemittance(client, situation);
    }
    const jobId = await scheduleJob(
      client,
      { type: 'issue-merchant-remittance', merchantId: demo.merchantId },
      scheduledAt,
    );
    const { supersedingRemittance } = await prepareJobPlan(
      client,
      jobId,
      'issue-merchant-remittance',
    );
    const issuing = { table: 'Remittance', on: 'UPDATE', when: `NEW."status" = 'ISSUED'` } as const;
    await interruptAt(client, issuing, () =>
      expect(runJobPhase(jobId, 'execute', client)).rejects.toThrow('interrupted'),
    );
    const { remittances } = await readPeriods();
    expect(remittances.map(({ status }) => status).sort()).toEqual(['CLOSED', 'CLOSED', 'OPEN']);
    expect((await readJob(client, jobId)).resultKey).toBeNull();

    await runPhases(client, jobId, ['execute', 'complete']);
    expect((await readJob(client, jobId)).resultKey).toBe(supersedingRemittance?.tag);
  });

  // Issue 117: a report and the evening payment request end in the same minute, and each of them,
  // or a donation, can be the first to open the next period.
  it.each([
    ['report', 'request'],
    ['request', 'report'],
    ['donation', 'report', 'request'],
    ['donation', 'request', 'report'],
    ['at once'],
  ])('leaves one open period after jobs of the same minute: %s %s %s', async (...order) => {
    const { client } = fixture;
    const { merchantId, partnershipId } = demo;
    await makeDonation(client, donation());
    const scheduledAt = new Date('2036-03-01T11:00:00.000Z');
    const ended = { data: { closedBy: scheduledAt } };
    await client.acknowledgement.updateMany(ended);
    await client.remittance.updateMany(ended);

    const report = await scheduleJob(
      client,
      { type: 'rotate-acknowledgement', partnershipId },
      scheduledAt,
    );
    const request = await scheduleJob(
      client,
      { type: 'issue-merchant-remittance', merchantId },
      scheduledAt,
    );
    // Both plan first, so neither plan knows the period that the other one opens.
    await prepareJobPlan(client, report, 'rotate-acknowledgement');
    await prepareJobPlan(client, request, 'issue-merchant-remittance');
    const runners: Record<string, () => Promise<unknown>> = {
      report: () => runPhases(client, report, ['execute', 'complete']),
      request: () => runPhases(client, request, ['execute', 'complete']),
      donation: () =>
        ensureOpenAcknowledgement(client, {
          partnershipId,
          scheduled: false,
          timestamp: scheduledAt,
        }),
    };
    if (order[0] === 'at once') await Promise.all([runners.report(), runners.request()]);
    else for (const name of order) await runners[name]();

    expect(await readJob(client, report)).toMatchObject({ status: 'COMPLETED' });
    expect(await readJob(client, request)).toMatchObject({ status: 'COMPLETED' });
    expect(await readPeriods()).toMatchObject({
      acknowledgements: [{ status: 'CLOSED' }, { status: 'OPEN', count: 0 }],
      remittances: [{ status: 'ISSUED' }, { status: 'OPEN', count: 0 }],
    });
  });

  it('accepts only a transaction where one is needed', () => {
    // Checked by `pnpm typecheck`, which fails if the second line stops being an error.
    const accepts = (client: PrismaClient, tx: Transaction) => {
      let needed: Transaction = tx;
      // @ts-expect-error A plain connection saves every step on its own.
      needed = client;
      return needed;
    };
    expect(accepts).toBeTypeOf('function');
  });
});
