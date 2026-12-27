import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  discoverScheduledJobs,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/jobs';
import { prepareJob, runJobPhase } from '@/system/scheduling/phases';
import { createScheduledTask } from '@/system/scheduling/types';
import { startDatabaseFixture } from '@/tests/integration/fixture';

describe.sequential('overdue collection', () => {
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

  it('reminds every shop on a shared account that has not paid, and none that has', async () => {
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

  it('reminds shops that paid part of a late remittance about the rest', async () => {
    const { client } = fixture;
    const scheduledAt = new Date('2035-05-02T12:00:00.000Z');
    const dueBy = new Date('2035-05-02T11:30:00.000Z');
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    // The first shop's job reconciles the account. The second one's uses its result.
    const merchants = await client.merchant.findMany({
      where: { partnerships: { some: {} } },
      orderBy: { id: 'asc' },
      take: 2,
    });
    const tags = merchants.map(({ tag }, index) => `REM-KUL-${tag}-741000${index}-V0`);
    for (const [index, { id: merchantId }] of merchants.entries()) {
      await client.remittance.create({
        data: {
          tag: tags[index],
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
      await client.credit.create({
        data: { bankAccountId, amount: 600, detailOne: tags[index], createdAt: dueBy },
      });
    }

    await discoverScheduledJobs(
      client,
      merchants.map(({ id, tag }) =>
        createScheduledTask(
          { type: 'collect-overdue-remittances', merchantId: id },
          scheduledAt,
          `collect-partial-${tag}`,
        ),
      ),
    );
    await runDispatchedJobs();

    const jobs = await client.scheduledJobRun.findMany({ where: { scheduledAt } });
    expect(jobs.map(({ status, lastError }) => ({ status, lastError }))).toEqual(
      merchants.map(() => ({ status: 'COMPLETED', lastError: null })),
    );
    for (const tag of tags) {
      const remittance = await client.remittance.findUniqueOrThrow({
        where: { tag },
        include: { remittanceSupplementaries: true },
      });
      expect(remittance).toMatchObject({
        status: 'DELAYED',
        balance: 400,
        remittanceSupplementaries: [{ balance: 400 }],
      });
    }
  });

  it('flags the rest of a late settlement that was paid in part', async () => {
    const { client } = fixture;
    const scheduledAt = new Date('2035-05-03T03:00:00.000Z');
    const dueBy = new Date('2035-05-03T02:30:00.000Z');
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    const { id: charityId, tag: charityTag } = await client.charity.findFirstOrThrow();
    const tag = `ADV-KUL-${charityTag}-7420000-V0`;
    await client.settlement.create({
      data: {
        tag,
        trusteeAccountId: bankAccountId,
        charityId,
        amount: 1_000,
        balance: 1_000,
        count: 1,
        createdAt: dueBy,
        dueBy,
      },
    });
    await client.debit.create({
      data: { bankAccountId, amount: 600, detailOne: tag, createdAt: dueBy },
    });

    await discoverScheduledJobs(client, [
      createScheduledTask(
        { type: 'settle-overdue-settlements', bankAccountId },
        scheduledAt,
        'settle-partial',
      ),
    ]);
    await runDispatchedJobs();

    const job = await client.scheduledJobRun.findFirstOrThrow({ where: { scheduledAt } });
    expect(job).toMatchObject({ status: 'COMPLETED', lastError: null });
    const settlement = await client.settlement.findUniqueOrThrow({
      where: { tag },
      include: { settlementSupplementaries: true },
    });
    expect(settlement).toMatchObject({
      status: 'PENDING',
      balance: 400,
      settlementSupplementaries: [{ balance: 400 }],
    });
  });

  /** Runs a job up to and including `mark-overdue`, as if it was interrupted there. */
  async function runUntilMarked(jobId: string) {
    const { phases } = await prepareJob(jobId, fixture.client);
    for (const phase of phases.slice(0, phases.indexOf('mark-overdue') + 1)) {
      await runJobPhase(jobId, phase, fixture.client);
    }
  }

  it.each([
    { payment: 'nothing', paid: 0, day: '04' },
    { payment: 'a part', paid: 600, day: '05' },
  ])('retries reminders after $payment was paid', async ({ paid, day }) => {
    const { client } = fixture;
    const scheduledAt = new Date(`2035-05-${day}T12:00:00.000Z`);
    const dueBy = new Date(`2035-05-${day}T11:30:00.000Z`);
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    const { id: merchantId, tag: merchantTag } = await client.merchant.findFirstOrThrow({
      where: { partnerships: { some: {} } },
      orderBy: { id: 'asc' },
    });
    const tag = `REM-KUL-${merchantTag}-74300${day}-V0`;
    const alreadyLateTag = `REM-KUL-${merchantTag}-74400${day}-V0`;
    for (const [remittanceTag, status] of [
      [tag, 'ISSUED'],
      [alreadyLateTag, 'DELAYED'],
    ] as const) {
      await client.remittance.create({
        data: {
          tag: remittanceTag,
          merchantId,
          amount: 1_000,
          balance: 1_000,
          count: 1,
          closedBy: dueBy,
          dueBy,
          createdAt: dueBy,
          issuedAt: dueBy,
          status,
        },
      });
    }
    if (paid > 0) {
      await client.credit.create({
        data: { bankAccountId, amount: paid, detailOne: tag, createdAt: dueBy },
      });
    }

    const task = createScheduledTask(
      { type: 'collect-overdue-remittances', merchantId },
      scheduledAt,
      `collect-retry-${day}`,
    );
    await discoverScheduledJobs(client, [task]);
    await runUntilMarked(task.jobId);
    await runJob(task.jobId);

    expect(
      await client.scheduledJobRun.findUniqueOrThrow({ where: { id: task.jobId } }),
    ).toMatchObject({ status: 'COMPLETED', failureCount: 0 });
    expect(
      await client.remittance.findUniqueOrThrow({
        where: { tag },
        include: { remittanceSupplementaries: true },
      }),
    ).toMatchObject({
      status: 'DELAYED',
      balance: 1_000 - paid,
      remittanceSupplementaries: [{ balance: 1_000 - paid }],
    });
    expect(
      await client.remittanceSupplementary.count({ where: { remittanceTag: alreadyLateTag } }),
    ).toBe(0);
  });

  it.each([
    { payment: 'nothing', paid: 0, day: '06' },
    { payment: 'a part', paid: 600, day: '07' },
  ])('retries late settlements after $payment was paid', async ({ paid, day }) => {
    const { client } = fixture;
    const scheduledAt = new Date(`2035-05-${day}T03:00:00.000Z`);
    const dueBy = new Date(`2035-05-${day}T02:30:00.000Z`);
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    const { id: charityId, tag: charityTag } = await client.charity.findFirstOrThrow();
    const tag = `ADV-KUL-${charityTag}-74500${day}-V0`;
    await client.settlement.create({
      data: {
        tag,
        trusteeAccountId: bankAccountId,
        charityId,
        amount: 1_000,
        balance: 1_000,
        count: 1,
        createdAt: dueBy,
        dueBy,
      },
    });
    if (paid > 0) {
      await client.debit.create({
        data: { bankAccountId, amount: paid, detailOne: tag, createdAt: dueBy },
      });
    }

    const task = createScheduledTask(
      { type: 'settle-overdue-settlements', bankAccountId },
      scheduledAt,
      `settle-retry-${day}`,
    );
    await discoverScheduledJobs(client, [task]);
    await runUntilMarked(task.jobId);
    await runJob(task.jobId);

    expect(
      await client.scheduledJobRun.findUniqueOrThrow({ where: { id: task.jobId } }),
    ).toMatchObject({ status: 'COMPLETED', failureCount: 0 });
    expect(
      await client.settlement.findUniqueOrThrow({
        where: { tag },
        include: { settlementSupplementaries: true },
      }),
    ).toMatchObject({
      status: 'PENDING',
      balance: 1_000 - paid,
      settlementSupplementaries: [{ balance: 1_000 - paid }],
    });
  });
});
