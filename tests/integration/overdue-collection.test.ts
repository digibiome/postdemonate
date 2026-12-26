import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  discoverScheduledJobs,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/jobs';
import { prepareJob, runJobPhase } from '@/system/scheduling/phases';
import { createScheduledTask } from '@/system/scheduling/types';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('overdue collection for shops that share a bank account', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  async function runJob(jobId: string) {
    const { phases } = await prepareJob(jobId, fixture.client);
    for (const phase of phases) await runJobPhase(jobId, phase, fixture.client);
  }

  /** Dispatches like the scheduler does each minute, until no job is left to recover. */
  async function runDispatchedJobs() {
    for (let minute = 0; minute < 30; minute += 1) {
      const jobs = await loadRecoverableScheduledJobs(fixture.client);
      if (jobs.length === 0) return;
      await Promise.allSettled(filterRecoverableJobsForDispatch(jobs).map(({ id }) => runJob(id)));
    }
    throw new Error('Jobs are still recoverable after 30 minutes');
  }

  it('reminds every shop that has not paid, and none that has', async () => {
    const { client } = fixture;
    const scheduledAt = new Date('2035-05-01T12:00:00.000Z');
    const dueBy = new Date('2035-05-01T11:30:00.000Z');
    const { id: bankAccountId, balance } = await client.bankAccount.findFirstOrThrow();
    const merchants = await client.merchant.findMany({
      where: { partnerships: { some: {} } },
      orderBy: { id: 'asc' },
    });
    expect(merchants.length).toBeGreaterThanOrEqual(5);

    const remittances = merchants.map(({ id, tag }, index) => ({
      merchantId: id,
      tag: `REM-KUL-${tag}-740000${index}-V0`,
      // The first shop to run and one in the middle have paid.
      paid: index === 0 || index === 2,
    }));
    for (const { merchantId, tag, paid } of remittances) {
      await client.remittance.create({
        data: {
          tag,
          merchantId,
          amount: 1_000,
          balance: 1_000,
          count: 1,
          closedBy: dueBy,
          dueBy,
          createdAt: dueBy,
          issuedAt: dueBy,
          status: 'ISSUED',
        },
      });
      if (paid) {
        await client.credit.create({
          data: { bankAccountId, amount: 1_000, detailOne: tag, createdAt: dueBy },
        });
      }
    }
    const unknown = await client.credit.create({
      data: { bankAccountId, amount: 700, detailOne: 'NO REFERENCE', createdAt: dueBy },
    });

    const tasks = merchants.map(({ id, tag }) =>
      createScheduledTask(
        { type: 'collect-overdue-remittances', merchantId: id },
        scheduledAt,
        `collect-${tag}`,
      ),
    );
    await discoverScheduledJobs(client, tasks);
    await runDispatchedJobs();

    const jobs = await client.scheduledJobRun.findMany({ orderBy: { id: 'asc' } });
    expect(jobs.map(({ status, lastError }) => ({ status, lastError }))).toEqual(
      merchants.map(() => ({ status: 'COMPLETED', lastError: null })),
    );

    for (const { tag, paid } of remittances) {
      const remittance = await client.remittance.findUniqueOrThrow({
        where: { tag },
        include: { remittanceSupplementaries: true },
      });
      expect({
        tag,
        status: remittance.status,
        reminders: remittance.remittanceSupplementaries.map(({ balance }) => balance),
      }).toEqual({ tag, status: paid ? 'RECEIVED' : 'DELAYED', reminders: paid ? [] : [1_000] });
    }

    // One reconciliation serves every shop, so a payment is only tried once that evening.
    expect(await client.reconciliation.count()).toBe(1);
    const { matchAttemptCount } = await client.credit.findUniqueOrThrow({
      where: { id: unknown.id },
    });
    expect(matchAttemptCount).toBe(1);
    const account = await client.bankAccount.findUniqueOrThrow({ where: { id: bankAccountId } });
    expect(account.balance - balance).toBe(2_000 + 700);
  });
});
