import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
} from '@/system/scheduling/queue/next';
import { discoverScheduledJobs } from '@/system/scheduling/queue/store';
import { prepareJob } from '@/system/scheduling/queue/run';
import { createScheduledTask } from '@/system/scheduling/queue/tasks';
import { loadDemo, loadTrusteeAccount } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import { prepareJobPlan, readJob, runJob, runPhases, scheduleJob } from '@/tests/integration/jobs';
import { createIssuedRemittance } from '@/tests/integration/remittances';
import { createScheduledSettlement } from '@/tests/integration/settlements';

describe.sequential('overdue collection', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  /** Dispatches like the scheduler does each minute, until no job is left to recover. */
  async function runDispatchedJobs() {
    for (let minute = 0; minute < 30; minute += 1) {
      const jobs = await loadRecoverableScheduledJobs(fixture.client);
      if (jobs.length === 0) return;
      await Promise.allSettled(
        filterRecoverableJobsForDispatch(jobs).map(({ id }) => runJob(fixture.client, id)),
      );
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
    await runPhases(fixture.client, jobId, phases.slice(0, phases.indexOf('mark-overdue') + 1));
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
    await runJob(client, task.jobId);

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
    await runJob(client, task.jobId);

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

  it('marks an unpaid remittance and its donation as late, and sends a reminder', async () => {
    const { client } = fixture;
    const { merchantId } = await loadDemo(client, 'mcgyver');
    const { tag, donationTag } = await createIssuedRemittance(client, {
      tag: 'REM-KUL-MCG-7340001-V0',
      amount: 8_000,
      createdAt: new Date('2035-03-31T00:00:00.000Z'),
      dueBy: new Date('2035-04-01T00:00:00.000Z'),
    });
    const jobId = await scheduleJob(
      client,
      { type: 'collect-overdue-remittances', merchantId },
      '2035-05-01T12:00:00.000Z',
    );
    const plan = await prepareJobPlan(client, jobId, 'collect-overdue-remittances');
    expect(plan.overdueRemittanceTags).toEqual([tag]);
    await runJob(client, jobId);

    expect(
      await client.remittance.findUniqueOrThrow({
        where: { tag },
        include: { remittanceSupplementaries: true },
      }),
    ).toMatchObject({
      status: 'DELAYED',
      lastReconciliationTag: null,
      remittanceSupplementaries: [
        { balance: 8_000, tag: expect.stringMatching(/^RMD-REM-KUL-MCG-7340001-V0-/) },
      ],
    });
    const donation = await client.donation.findUniqueOrThrow({ where: { tag: donationTag } });
    expect(donation.status).toBe('DELAYED');
  });

  describe('waits for the simulated payment of the same minute', () => {
    const SCHEDULED_AT = '2036-01-01T06:00:00.000Z';
    const TIMES = {
      createdAt: new Date(SCHEDULED_AT),
      dueBy: new Date('2036-01-02T00:00:00.000Z'),
    };

    it('from a shop, before it collects', async () => {
      const { client } = fixture;
      const { merchantId } = await loadDemo(client, 'mcgyver');
      const { tag } = await createIssuedRemittance(client, {
        ...TIMES,
        tag: 'REM-KUL-MCG-7360002-V0',
        amount: 15_000,
      });
      const simulation = await scheduleJob(
        client,
        { type: 'simulate-merchant-remittance', merchantId },
        SCHEDULED_AT,
      );
      const overdue = await scheduleJob(
        client,
        { type: 'collect-overdue-remittances', merchantId },
        SCHEDULED_AT,
      );
      await prepareJob(simulation, client);
      await expect(prepareJob(overdue, client)).rejects.toThrow(
        `Remittance simulation job ${simulation} must complete`,
      );

      await runJob(client, simulation);
      const plan = await prepareJobPlan(client, overdue, 'collect-overdue-remittances');
      expect(plan.preliminaryReconciliation.credits.matched).toEqual([[expect.any(Number), tag]]);
    });

    it('to a charity, before it settles', async () => {
      const { client } = fixture;
      const { id: bankAccountId } = await loadTrusteeAccount(client);
      const { tag } = await createScheduledSettlement(client, {
        ...TIMES,
        tag: 'ADV-KUL-TLF-7360001-V0',
        amount: 5_000,
      });
      const simulation = await scheduleJob(
        client,
        { type: 'simulate-trustee-settlement', bankAccountId },
        SCHEDULED_AT,
      );
      const overdue = await scheduleJob(
        client,
        { type: 'settle-overdue-settlements', bankAccountId },
        SCHEDULED_AT,
      );
      await prepareJob(simulation, client);
      await runPhases(client, simulation, ['execute']);
      // The payment is there, but the job that made it is not verified yet.
      await expect(prepareJob(overdue, client)).rejects.toThrow(
        `Settlement simulation job ${simulation} must complete`,
      );
      expect((await readJob(client, overdue)).status).toBe('DISCOVERED');

      await runPhases(client, simulation, ['complete']);
      const plan = await prepareJobPlan(client, overdue, 'settle-overdue-settlements');
      expect(plan.preliminaryReconciliation.debits.matched).toEqual([[expect.any(Number), tag]]);
    });
  });
});
