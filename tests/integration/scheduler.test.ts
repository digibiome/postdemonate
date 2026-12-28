import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { start } from 'workflow/api';
import { resolveMerchantTrusteeAccount } from '@/services/banking/verification';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling';
import { processSchedulerMinute } from '@/system/scheduling/minute';
import { prepareJob, runJobPhase } from '@/system/scheduling/phases';
import {
  ensureScheduler,
  ensureSchedulerForDonation,
  inspectScheduler,
} from '@/system/scheduling/scheduler';
import { addTrusteeAccount, loadDemo, loadTrusteeAccount } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import { interruptAt } from '@/tests/integration/interruptions';
import { dispatchableJobIds, readJob, runPhases, scheduleJob } from '@/tests/integration/jobs';
import { createIssuedRemittance } from '@/tests/integration/remittances';
import { donationScheduler } from '@/workflows/scheduler';

describe.sequential('the job scheduler', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fixture?.dispose();
  });

  it('keeps one position, and follows changes to the schedules', async () => {
    const { client } = fixture;
    const alarmAt = (time: string) => ({
      logicalScheduledAt: time,
      alarmAt: time,
      reason: 'domain',
    });
    const beforeOne = Date.parse('2040-01-01T00:01:00.000Z');
    const afterOne = Date.parse('2040-01-01T01:01:00.000Z');
    const one = '2040-01-01T01:00:00.000Z';
    expect(await ensureScheduler(beforeOne, client)).toMatchObject(alarmAt(one));
    // Its own minute was missed, so it goes back to it.
    expect(await ensureScheduler(afterOne, client)).toMatchObject(alarmAt(one));

    await client.merchant.updateMany({
      where: { tag: 'CHRIS' },
      data: { acknowledgementFrequency: '5 * * * *' },
    });
    const earlier = '2040-01-01T00:05:00.000Z';
    expect(await ensureScheduler(beforeOne, client)).toMatchObject(alarmAt(earlier));
    expect(await inspectScheduler(client)).toMatchObject({
      state: { logicalScheduledAt: earlier, reason: 'domain' },
      alarmAt: earlier,
    });
  });

  it('closes the hourly periods of all shops in the same minute', async () => {
    // Each separate minute wakes the database and keeps it awake for five more.
    const frequencies = await fixture.client.merchant.findMany({
      distinct: 'acknowledgementFrequency',
      select: { acknowledgementFrequency: true },
    });
    expect(frequencies).toEqual([{ acknowledgementFrequency: '0 * * * *' }]);
  });

  it('schedules every trustee account, and refuses a shop that has two', async () => {
    const { client } = fixture;
    const { id: bankAccountId } = await addTrusteeAccount(client, {
      tag: 'SECOND',
      reconciliationFrequency: '7 * * * *',
      settlementAdviceFrequency: '8 * * * *',
    });
    const due = new Date('2040-01-01T00:07:00.000Z');
    expect(await selectDueScheduledTasks(client, due)).toContainEqual(
      expect.objectContaining({ type: 'reconcile-trustee', bankAccountId }),
    );
    expect(await selectNextScheduledAt(client, new Date('2040-01-01T00:01:00.000Z'))).toEqual(due);

    const { merchantId } = await loadDemo(client, 'mcgyver');
    await expect(resolveMerchantTrusteeAccount(client, merchantId)).rejects.toThrow(
      'exactly one trustee bank account; found 2',
    );
  });

  it('stores a job once when two schedulers find it at the same time', async () => {
    const { client } = fixture;
    const { merchantId } = await loadDemo(client, 'mcgyver');
    const discover = () =>
      scheduleJob(
        client,
        { type: 'simulate-merchant-remittance', merchantId },
        '2027-01-01T00:00:42.000Z',
      );
    const id = `sj-v1-inbound-${merchantId}-202701010000`;
    expect(await Promise.all([discover(), discover()])).toEqual([id, id]);
    expect(await client.scheduledJobRun.count({ where: { id } })).toBe(1);
  });

  it('starts a simulated payment before the overdue job of the same minute', async () => {
    const { client } = fixture;
    const { id: bankAccountId } = await loadTrusteeAccount(client);
    const scheduledAt = '2036-01-01T07:00:00.000Z';
    const overdue = await scheduleJob(
      client,
      { type: 'settle-overdue-settlements', bankAccountId },
      scheduledAt,
    );
    const simulation = await scheduleJob(
      client,
      { type: 'simulate-trustee-settlement', bankAccountId },
      scheduledAt,
    );
    expect(await dispatchableJobIds(client)).toEqual([simulation, overdue]);

    // A shop's payment too, although the job that needs it is for an account.
    const { merchantId } = await loadDemo(client, 'mcgyver');
    const payment = await scheduleJob(
      client,
      { type: 'simulate-merchant-remittance', merchantId },
      scheduledAt,
    );
    expect(await dispatchableJobIds(client)).toEqual([simulation, payment, overdue]);
  });

  it('gives up on a job after five failures, and lets the next one run', async () => {
    const { client } = fixture;
    const { id: bankAccountId } = await loadTrusteeAccount(client);
    const createdAt = new Date('2037-01-01T03:00:00.000Z');
    const { tag } = await createIssuedRemittance(client, {
      tag: 'REM-KUL-MCG-7370001-V0',
      amount: 1_000,
      createdAt,
      dueBy: new Date('2037-01-02T00:00:00.000Z'),
    });
    await client.credit.create({
      data: { bankAccountId, amount: 1_000, detailOne: tag, createdAt },
    });
    const reconcile = (scheduledAt: string) =>
      scheduleJob(client, { type: 'reconcile-trustee', bankAccountId }, scheduledAt);
    const stuck = await reconcile('2037-01-01T04:00:00.000Z');
    await prepareJob(stuck, client);
    await runPhases(client, stuck, ['reconciliation-header']);
    const next = await reconcile('2037-01-01T05:00:00.000Z');
    await expect(prepareJob(next, client)).rejects.toThrow(
      `Active reconciliation job ${stuck} must complete first`,
    );

    // The payment was never recorded, so the job cannot be verified.
    let error: Error | undefined;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect(await readJob(client, stuck)).toMatchObject({
        status: 'RUNNING',
        failureCount: attempt - 1,
      });
      error = await runJobPhase(stuck, 'reconciliation-complete', client).then(
        () => undefined,
        (reason: Error) => reason,
      );
      expect(error).toBeInstanceOf(Error);
    }
    expect(await readJob(client, stuck)).toMatchObject({
      status: 'FAILED',
      failureCount: 5,
      lastError: error!.message,
    });

    await prepareJob(next, client);
    expect(await dispatchableJobIds(client)).toEqual([next]);
  });

  it('runs every job of a minute, one after another, before it moves on', async () => {
    const { client } = fixture;
    // Reports close and reminders go out at this minute, for every shop.
    const minute = '2027-01-01T12:00:00.000Z';
    const due = await selectDueScheduledTasks(client, new Date(minute));
    const kinds = due.map(({ type }) => type);
    expect(kinds.filter((type) => type === 'rotate-acknowledgement').length).toBeGreaterThan(4);
    expect(kinds.filter((type) => type === 'collect-overdue-remittances').length).toBeGreaterThan(
      4,
    );

    expect(await processSchedulerMinute(minute, client)).toMatchObject({
      logicalScheduledAt: '2027-01-01T13:00:00.000Z',
      reason: 'domain',
    });
    const jobs = await client.scheduledJobRun.findMany();
    expect(jobs).toHaveLength(due.length);
    for (const job of jobs) expect(job).toMatchObject({ status: 'COMPLETED', failureCount: 0 });

    // The same minute again finds nothing left to do.
    await processSchedulerMinute(minute, client);
    expect(await client.scheduledJobRun.findMany()).toEqual(jobs);
  });

  it('comes back a minute later for a job that fails, and finishes the others', async () => {
    const { client } = fixture;
    const minute = '2040-01-01T05:00:00.000Z';
    const [{ jobId }, ...others] = await selectDueScheduledTasks(client, new Date(minute));
    expect(others.length).toBeGreaterThan(0);

    const next = await interruptAt(
      client,
      {
        table: 'ScheduledJobRun',
        on: 'UPDATE',
        when: `NEW."id" = '${jobId}' AND NEW."status" = 'RUNNING'`,
      },
      () => processSchedulerMinute(minute, client),
    );
    expect(next).toMatchObject({ reason: 'recovery' });
    expect(await readJob(client, jobId)).toMatchObject({ status: 'PREPARED', failureCount: 2 });
    for (const other of others) {
      expect(await readJob(client, other.jobId)).toMatchObject({ status: 'COMPLETED' });
    }

    await processSchedulerMinute((next as { logicalScheduledAt: string }).logicalScheduledAt);
    expect(await readJob(client, jobId)).toMatchObject({ status: 'COMPLETED', failureCount: 2 });
  });

  it('runs a preview only when asked, once, and without the minutes it missed', async () => {
    const { client } = fixture;
    const missed = '2027-01-01T01:00:00.000Z';
    await ensureScheduler(Date.parse('2027-01-01T00:01:00.000Z'), client);
    expect(await inspectScheduler(client)).toMatchObject({ alarmAt: missed });

    vi.stubEnv('VERCEL_ENV', 'preview');
    const before = await inspectScheduler(client);
    await ensureSchedulerForDonation();
    expect(await inspectScheduler(client)).toEqual(before);
    expect(await ensureScheduler(Date.parse('2027-01-03T04:30:00.000Z'), client)).toMatchObject({
      logicalScheduledAt: '2027-01-03T05:00:00.000Z',
      reason: 'domain',
    });

    const scheduledAt = '2026-12-01T05:00:00.000Z';
    const run = await start(donationScheduler, [{ scheduledAt }]);
    expect(await run.returnValue).toEqual({ scheduledAt, next: expect.any(String) });
    const jobs = await client.scheduledJobRun.findMany({ select: { status: true } });
    expect(jobs.length).toBeGreaterThan(0);
    expect(new Set(jobs.map(({ status }) => status))).toEqual(new Set(['COMPLETED']));
  });

  // Keep this last: it leaves a live every-minute schedule that a minute rollover fires.
  it('finds a due job and runs it through its workflow', async () => {
    const { client } = fixture;
    const { merchantId } = await loadDemo(client, 'chris');
    const scheduledAt = new Date(Math.floor(Date.now() / 60_000) * 60_000);
    // Half an hour away, so that no other schedule is due now or at the next minute.
    const inactive = `${(scheduledAt.getUTCMinutes() + 30) % 60} * * * *`;
    await client.merchant.updateMany({
      data: {
        acknowledgementFrequency: inactive,
        remittanceAdviceFrequency: inactive,
        overdueRemittanceFrequency: inactive,
      },
    });
    await client.bankAccount.updateMany({
      data: {
        reconciliationFrequency: inactive,
        settlementAdviceFrequency: inactive,
        overdueSettlementFrequency: inactive,
      },
    });
    await client.settlementSimulation.updateMany({ data: { settlementFrequency: inactive } });
    await client.remittanceSimulation.updateMany({ data: { remittanceFrequency: inactive } });
    await client.remittanceSimulation.update({
      where: { id: merchantId },
      data: { remittanceFrequency: '* * * * *' },
    });

    const due = await selectDueScheduledTasks(client, scheduledAt);
    expect(due).toMatchObject([
      {
        type: 'simulate-merchant-remittance',
        merchantId,
        scheduledAt: scheduledAt.toISOString(),
      },
    ]);
    expect(await ensureScheduler(scheduledAt.getTime(), client)).toMatchObject({
      logicalScheduledAt: scheduledAt.toISOString(),
    });

    const [{ jobId }] = due;
    await vi.waitFor(
      async () =>
        expect(await readJob(client, jobId)).toMatchObject({
          status: 'COMPLETED',
          resultKey: 'credits:0',
        }),
      { timeout: 10_000 },
    );
  });
});
