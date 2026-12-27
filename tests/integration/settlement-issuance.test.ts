import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadTrusteeAccount } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import {
  prepareJobPlan,
  readJob,
  runJob,
  runPhases,
  runPhaseTwiceAtOnce,
  scheduleJob,
} from '@/tests/integration/jobs';
import { createReceivedRemittance } from '@/tests/integration/remittances';

describe.sequential('settlement issuance', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let bankAccountId: number;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
    ({ id: bankAccountId } = await loadTrusteeAccount(fixture.client));
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  it('creates no empty payment when no donation is ready', async () => {
    const { client } = fixture;
    const jobId = await scheduleJob(
      client,
      { type: 'issue-trustee-settlements', bankAccountId },
      '2027-01-01T01:00:00.000Z',
    );
    const plan = await prepareJobPlan(client, jobId, 'issue-trustee-settlements');
    expect(plan).toMatchObject({ paymentSchedule: null, advices: [] });
    await runPhases(client, jobId, ['execute', 'complete']);

    expect(await readJob(client, jobId)).toMatchObject({
      status: 'COMPLETED',
      resultKey: 'zero-work',
    });
    expect(await client.paymentSchedule.count({ where: { scheduledJobId: jobId } })).toBe(0);
  });

  it('pays two charities in one payment and releases their donations', async () => {
    const { client } = fixture;
    const createdAt = new Date('2027-02-01T00:00:00.000Z');
    const dueBy = new Date('2027-02-02T02:00:00.000Z');
    const donationTags: string[] = [];
    for (const [tag, journey, amount] of [
      ['REM-KUL-MCG-7300001-V0', 'mcgyver', 100],
      ['REM-KUL-VERDANT-7300002-V0', 'besco', 200],
    ] as const) {
      const situation = { tag, journey, amount, createdAt, dueBy };
      donationTags.push((await createReceivedRemittance(client, situation)).donationTag);
    }

    const issuance = await scheduleJob(
      client,
      { type: 'issue-trustee-settlements', bankAccountId },
      '2027-02-01T01:00:00.000Z',
    );
    const { paymentSchedule, advices } = await prepareJobPlan(
      client,
      issuance,
      'issue-trustee-settlements',
    );
    expect(paymentSchedule).toMatchObject({ amount: 300, count: 2 });
    expect(advices.map(({ tag }) => tag)).toEqual([
      expect.stringMatching(/^ADV-KUL-/),
      expect.stringMatching(/^ADV-KUL-/),
    ]);
    await runPhaseTwiceAtOnce(client, issuance, 'execute');
    await runPhases(client, issuance, ['execute', 'complete', 'complete']);

    const payments = await client.paymentSchedule.findMany({
      where: { scheduledJobId: issuance },
      include: { settlements: { include: { remittanceSettlements: true } } },
    });
    expect(payments).toMatchObject([{ amount: 300, count: 2 }]);
    const { settlements } = payments[0];
    expect(settlements.map(({ remittanceSettlements }) => remittanceSettlements.length)).toEqual([
      1, 1,
    ]);
    const donations = () =>
      client.donation.findMany({ where: { tag: { in: donationTags } }, orderBy: { tag: 'asc' } });
    const scheduled = { status: 'SCHEDULED', settlementTag: expect.stringMatching(/^ADV-/) };
    expect(await donations()).toMatchObject([scheduled, scheduled]);

    const simulation = await scheduleJob(
      client,
      { type: 'simulate-trustee-settlement', bankAccountId },
      '2027-02-01T02:00:00.000Z',
    );
    await prepareJobPlan(client, simulation, 'simulate-trustee-settlement');
    await runPhases(client, simulation, ['execute', 'execute', 'complete']);

    await runJob(
      client,
      await scheduleJob(
        client,
        { type: 'reconcile-trustee', bankAccountId },
        '2027-02-01T03:00:00.000Z',
      ),
    );
    const released = { status: 'RELEASED', releasedAt: expect.any(Date) };
    expect(await donations()).toMatchObject([released, released]);
  });
});
