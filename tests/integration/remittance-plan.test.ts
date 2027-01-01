import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { supersedeRemittances } from '@/repositories/remittance';
import type { RemittanceIssuancePlanData } from '@/services/collection/types';
import { prepareJob, runJobPhase } from '@/system/scheduling/queue/run';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import {
  prepareJobPlan,
  readJob,
  runPhases,
  runPhaseTwiceAtOnce,
  scheduleJob,
} from '@/tests/integration/jobs';
import { createClosedRemittance } from '@/tests/integration/remittances';

const SCHEDULED_AT = new Date('2036-03-01T11:00:00.000Z');
const LATER = new Date('2036-03-01T11:01:00.000Z');
const FIRST = 'REM-KUL-VERDANT-8100001-V0';
const SECOND = 'REM-KUL-VERDANT-8100002-V0';

describe.sequential('the remittance issuance plan', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;
  let merchantId: number;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
    const { partnership } = await fixture.client.demoJourney.findUniqueOrThrow({
      where: { key: 'besco' },
      include: { partnership: true },
    });
    merchantId = partnership.merchantId;
    // Leaves the job with only the remittances of the test.
    await fixture.client.remittance.updateMany({
      where: { merchantId, status: 'OPEN' },
      data: { closedBy: new Date('2040-01-01T00:00:00.000Z') },
    });
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  async function close(tag: string, amount: number, minutesBefore: number) {
    await createClosedRemittance(fixture.client, {
      tag,
      journey: 'besco',
      amount,
      createdAt: new Date(SCHEDULED_AT.getTime() - minutesBefore * 60_000),
      dueBy: SCHEDULED_AT,
    });
  }

  async function prepare(scheduledAt = SCHEDULED_AT) {
    const { client } = fixture;
    const jobId = await scheduleJob(
      client,
      { type: 'issue-merchant-remittance', merchantId },
      scheduledAt,
    );
    const plan = await prepareJobPlan(client, jobId, 'issue-merchant-remittance');
    // Only jobs planned by an earlier version lack the rest of the plan.
    return { jobId, plan: plan as RemittanceIssuancePlanData };
  }

  async function finish(jobId: string) {
    await runPhases(fixture.client, jobId, ['execute', 'complete']);
    return await readJob(fixture.client, jobId);
  }

  const read = (tag: string) =>
    fixture.client.remittance.findUniqueOrThrow({
      where: { tag },
      include: { remittanceSupersessionsFrom: true },
    });

  it('issues a single remittance under its own tag', async () => {
    await close(FIRST, 300, 2);
    const { jobId, plan } = await prepare();
    expect(plan).toMatchObject({
      merchantId,
      scheduledJobId: jobId,
      issuedAt: SCHEDULED_AT.toISOString(),
      sourceRemittanceTags: [FIRST],
    });
    expect((await finish(jobId)).resultKey).toBe(FIRST);
    expect(await read(FIRST)).toMatchObject({
      status: 'ISSUED',
      scheduledJobId: jobId,
      issuedAt: SCHEDULED_AT,
    });
  });

  it('replaces several remittances with the planned one', async () => {
    await close(FIRST, 300, 2);
    await close(SECOND, 500, 1);
    const { jobId, plan } = await prepare();
    const { tag, dueBy } = plan.supersedingRemittance;
    expect((await finish(jobId)).resultKey).toBe(tag);
    expect(await read(tag)).toMatchObject({
      status: 'ISSUED',
      amount: 800,
      balance: 800,
      count: 2,
      dueBy: new Date(dueBy),
      scheduledJobId: jobId,
    });
    for (const source of [FIRST, SECOND]) {
      const { status, remittanceSupersessionsFrom } = await read(source);
      expect(status).toBe('SUPERSEDED');
      expect(remittanceSupersessionsFrom).toMatchObject([{ toRemittanceTag: tag }]);
    }
  });

  it('issues and replaces only once, however often its steps repeat', async () => {
    const { client } = fixture;
    await close(FIRST, 300, 2);
    await close(SECOND, 500, 1);
    const { jobId } = await prepare();
    await runPhaseTwiceAtOnce(client, jobId, 'execute');
    await finish(jobId);
    expect({
      supersessions: await client.remittanceSupersession.count({
        where: { fromRemittanceTag: { in: [FIRST, SECOND] } },
      }),
      issued: await client.remittance.count({ where: { scheduledJobId: jobId } }),
      pending: await client.remittance.count({
        where: { tag: { in: [FIRST, SECOND] }, status: { in: ['OPEN', 'CLOSED'] } },
      }),
    }).toEqual({ supersessions: 2, issued: 1, pending: 0 });
  });

  it('leaves a remittance that closes after planning to the next job', async () => {
    await close(FIRST, 300, 2);
    const { jobId } = await prepare();
    await close(SECOND, 500, 1);
    expect((await finish(jobId)).resultKey).toBe(FIRST);
    expect((await read(SECOND)).status).toBe('CLOSED');

    const next = await prepare(LATER);
    expect(next.plan.sourceRemittanceTags).toEqual([SECOND]);
  });

  it('does not bill again what another job billed after planning', async () => {
    await close(FIRST, 300, 2);
    await close(SECOND, 500, 1);
    const first = await prepare();
    const second = await prepare(LATER);
    const [left, right] = await Promise.all([finish(first.jobId), finish(second.jobId)]);
    expect([left.resultKey, right.resultKey].filter((key) => key === 'zero-work')).toHaveLength(1);
    const issued = await fixture.client.remittance.findMany({
      where: { merchantId, status: 'ISSUED' },
    });
    expect(issued).toMatchObject([{ amount: 800, count: 2 }]);
  });

  it('continues an attempt that stopped before closing the replacement', async () => {
    await close(FIRST, 300, 2);
    await close(SECOND, 500, 1);
    const { jobId, plan } = await prepare();
    const { tag, dueBy } = plan.supersedingRemittance;
    await fixture.client.remittance.create({
      data: {
        tag,
        merchantId,
        scheduledJobId: jobId,
        createdAt: SCHEDULED_AT,
        closedBy: SCHEDULED_AT,
        dueBy: new Date(dueBy),
        openReason: 'SYSTEM_RECOVERY',
      },
    });
    await fixture.client.$transaction((tx) =>
      supersedeRemittances(tx, [FIRST, SECOND], tag, SCHEDULED_AT),
    );
    expect((await finish(jobId)).resultKey).toBe(tag);
    expect(await read(tag)).toMatchObject({ status: 'ISSUED', amount: 800, count: 2 });
  });

  it.each([1, 2])('finishes a job planned by the earlier version (%i sources)', async (count) => {
    await close(FIRST, 300, 2);
    if (count === 2) await close(SECOND, 500, 1);
    const { jobId, plan } = await prepare();
    const { sourceRemittanceTags, supersedingRemittance } = plan;
    await fixture.client.scheduledJobRun.update({
      where: { id: jobId },
      data: {
        planJson: JSON.stringify({
          version: 1,
          type: 'issue-merchant-remittance',
          sourceRemittanceTags,
        }),
      },
    });
    await prepareJob(jobId, fixture.client);
    expect((await finish(jobId)).resultKey).toBe(count === 1 ? FIRST : supersedingRemittance.tag);
  });

  describe('refuses to complete a job when', () => {
    async function issueBoth() {
      await close(FIRST, 300, 2);
      await close(SECOND, 500, 1);
      const { jobId, plan } = await prepare();
      await runPhases(fixture.client, jobId, ['execute']);
      return { jobId, tag: plan.supersedingRemittance.tag };
    }

    it('the amount differs from the donations', async () => {
      const { jobId, tag } = await issueBoth();
      await fixture.client.remittance.update({ where: { tag }, data: { amount: 900 } });
      await expect(runJobPhase(jobId, 'complete', fixture.client)).rejects.toThrow(
        'does not match its donations',
      );
    });

    it('the due time differs from the plan', async () => {
      const { jobId, tag } = await issueBoth();
      await fixture.client.remittance.update({ where: { tag }, data: { dueBy: SCHEDULED_AT } });
      await expect(runJobPhase(jobId, 'complete', fixture.client)).rejects.toThrow(
        'does not match its plan',
      );
    });

    it('a replaced remittance lost its link to the new one', async () => {
      const { jobId } = await issueBoth();
      await fixture.client.remittanceSupersession.delete({ where: { fromRemittanceTag: FIRST } });
      await expect(runJobPhase(jobId, 'complete', fixture.client)).rejects.toThrow(
        'has no replacement',
      );
    });

    it('a planned remittance is still owed', async () => {
      await close(FIRST, 300, 2);
      const { jobId } = await prepare();
      await fixture.client.scheduledJobRun.update({
        where: { id: jobId },
        data: { resultKey: 'zero-work' },
      });
      await expect(runJobPhase(jobId, 'complete', fixture.client)).rejects.toThrow(
        'is owed but not issued',
      );
    });
  });

  it('leaves an empty remittance closed', async () => {
    await close(FIRST, 0, 2);
    await close(SECOND, 500, 1);
    const { jobId, plan } = await prepare();
    expect(plan.sourceRemittanceTags).toEqual([SECOND]);
    expect((await finish(jobId)).resultKey).toBe(SECOND);
    expect(await read(FIRST)).toMatchObject({ status: 'CLOSED', issuedAt: null });
  });
});
