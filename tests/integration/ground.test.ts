import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createDonationWithClient } from '@/services/collection/donation';
import { ensureAcknowledgementVolume } from '@/services/collection/generation';
import { resolveDemoDonationTargetWithClient } from '@/services/demo';
import {
  createGroundToken,
  groundMode,
  matchesCredentials,
  verifyGroundToken,
} from '@/services/ground/access';
import {
  createManualJob,
  finishManualJob,
  listRecentJobs,
  runNextJobStep,
} from '@/system/operator/manual';
import { readDonationStages, runNextStage } from '@/system/operator/stages';
import { selectDueScheduledTasks } from '@/system/scheduling';
import { discoverScheduledJobs } from '@/system/scheduling/dispatch';
import type { ScheduledTaskInput } from '@/system/scheduling/types';
import { startDatabaseFixture } from '@/tests/integration/fixture';

const DEMOS = ['mcgyver', 'besco', 'melodies', 'airmalaysia', 'chris'];

describe.sequential('manual donation stages', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  async function donate(key: string) {
    const { client } = fixture;
    const target = await resolveDemoDonationTargetWithClient(client, key);
    const { amounts } = await client.demoJourney.findUniqueOrThrow({ where: { key } });
    const result = await createDonationWithClient(client, { ...target, amount: amounts[0] });
    if (!result.ok) throw new Error(result.message);
    await ensureAcknowledgementVolume({
      tag: result.data.acknowledgementTag,
      trigger: 'post-donation',
      client,
    });
    return result.data.tag;
  }

  async function release(tag: string) {
    const reached: string[] = [];
    for (;;) {
      const { donation } = await runNextStage(fixture.client, tag);
      reached.push(donation.stages[donation.reached].key);
      if (donation.next === null) return reached;
    }
  }

  it.each(DEMOS)('takes a %s donation to the charity, twice in a row', async (key) => {
    for (let round = 0; round < 2; round += 1) {
      const tag = await donate(key);
      expect(await release(tag)).toEqual([
        'acknowledged',
        'issued',
        'paid',
        'remitted',
        'scheduled',
        'settled',
        'released',
      ]);
      const journey = await readDonationStages(fixture.client, tag);
      expect(journey?.status).toBe('RELEASED');
      expect(journey?.stages.every(({ evidence }) => evidence.length > 0)).toBe(true);
    }
  });

  it('leaves the next donation in a new, open period', async () => {
    const { client } = fixture;
    const first = await donate('besco');
    await runNextStage(client, first);
    await runNextStage(client, first);
    const second = await donate('besco');
    const { acknowledgement } = await client.donation.findUniqueOrThrow({
      where: { tag: second },
      include: { acknowledgement: { include: { remittance: true } } },
    });
    expect(acknowledgement.status).toBe('OPEN');
    expect(acknowledgement.remittance?.status).toBe('OPEN');
    await release(first);
    expect((await readDonationStages(client, second))?.status).toBe('ACKNOWLEDGED');
    await release(second);
  });

  it('pays out the donations of missed evenings with the next payout', async () => {
    const { client } = fixture;
    const { partnershipId } = await resolveDemoDonationTargetWithClient(client, 'chris');
    const { merchantId } = await client.partnership.findUniqueOrThrow({
      where: { id: partnershipId },
    });
    const endEvening = () =>
      client.remittance.updateMany({
        where: { merchantId, status: 'OPEN' },
        data: { closedBy: new Date(Date.now() - 1_000) },
      });

    // Two evenings pass without a payout: only the hourly rotation runs after each.
    const tags: string[] = [];
    for (let evening = 0; evening < 2; evening += 1) {
      tags.push(await donate('chris'));
      await endEvening();
      await finishManualJob(
        client,
        await createManualJob(client, { type: 'rotate-acknowledgement', partnershipId }),
      );
    }
    // An empty one can be left from the tests before, when they run around 7 PM.
    const missed = await client.remittance.findMany({
      where: { merchantId, status: 'CLOSED', amount: { gt: 0 } },
    });
    expect(missed).toHaveLength(2);
    tags.push(await donate('chris'));
    await endEvening();
    const { donation } = await runNextStage(client, tags[0]);
    expect(donation.stages[donation.reached].key).toBe('issued');

    const donations = await client.donation.findMany({
      where: { tag: { in: tags } },
      include: { acknowledgement: { include: { remittance: true } } },
    });
    const advices = donations.map(({ acknowledgement }) => acknowledgement.remittance!);
    expect(new Set(advices.map(({ tag }) => tag)).size).toBe(1);
    const [advice] = advices;
    const total = await client.donation.aggregate({
      where: { acknowledgement: { remittanceTag: advice.tag } },
      _sum: { amount: true },
      _count: true,
    });
    expect(advice).toMatchObject({
      status: 'ISSUED',
      amount: total._sum.amount,
      balance: total._sum.amount,
      count: total._count,
    });
    expect(advice.amount).toBeGreaterThan(missed[0].amount + missed[1].amount);

    await release(tags[0]);
    for (const tag of tags) {
      expect((await readDonationStages(client, tag))?.status).toBe('RELEASED');
    }
  });

  it('asks for no payment after evenings without donations, and still bills the next one', async () => {
    const { client } = fixture;
    const { partnershipId } = await resolveDemoDonationTargetWithClient(client, 'airmalaysia');
    const { merchantId } = await client.partnership.findUniqueOrThrow({
      where: { id: partnershipId },
    });
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    const runJob = async (input: Parameters<typeof createManualJob>[1]) =>
      await finishManualJob(client, await createManualJob(client, input));
    // Settle what earlier tests left behind, so that the coming evenings start empty.
    await runJob({ type: 'issue-merchant-remittance', merchantId });
    await runJob({ type: 'simulate-merchant-remittance', merchantId });
    await runJob({ type: 'reconcile-trustee', bankAccountId });
    const credits = await client.credit.count();
    const waiting = { merchantId, status: 'ISSUED' as const };
    expect(await client.remittance.count({ where: waiting })).toBe(0);

    for (let evening = 0; evening < 2; evening += 1) {
      const issued = await runJob({ type: 'issue-merchant-remittance', merchantId });
      expect(issued).toMatchObject({ status: 'COMPLETED', resultKey: 'zero-work' });
      const paid = await runJob({ type: 'simulate-merchant-remittance', merchantId });
      expect(paid).toMatchObject({ status: 'COMPLETED', resultKey: 'credits:0' });
    }
    expect(await client.credit.count()).toBe(credits);
    expect(await client.remittance.count({ where: waiting })).toBe(0);

    const tag = await donate('airmalaysia');
    await release(tag);
    expect((await readDonationStages(client, tag))?.status).toBe('RELEASED');
    expect(await client.credit.count({ where: { amount: 0 } })).toBe(0);
  });

  it('never takes a minute the scheduler will use', async () => {
    const { client } = fixture;
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    // The trustee account reconciles at 00:00 UTC every day.
    const now = new Date('2035-01-01T23:59:30.000Z');
    const jobId = await createManualJob(client, { type: 'reconcile-trustee', bankAccountId }, now);
    const job = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
    expect(job.scheduledAt.toISOString()).toBe('2035-01-02T00:01:00.000Z');

    const due = await selectDueScheduledTasks(client, new Date('2035-01-02T00:00:00.000Z'));
    await expect(discoverScheduledJobs(client, due)).resolves.toBeUndefined();
    await client.scheduledJobRun.deleteMany({
      where: { scheduledAt: { gte: new Date('2035-01-01T00:00:00.000Z') } },
    });
  });

  it('runs every job type step by step, and resumes one that was left part-way', async () => {
    const { client } = fixture;
    const { id: partnershipId, merchantId } = await client.partnership.findFirstOrThrow();
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    const inputs: ScheduledTaskInput[] = [
      { type: 'rotate-acknowledgement', partnershipId },
      { type: 'issue-merchant-remittance', merchantId },
      { type: 'simulate-merchant-remittance', merchantId },
      { type: 'collect-overdue-remittances', merchantId },
      { type: 'reconcile-trustee', bankAccountId },
      { type: 'issue-trustee-settlements', bankAccountId },
      { type: 'simulate-trustee-settlement', bankAccountId },
      { type: 'settle-overdue-settlements', bankAccountId },
    ];
    const steps: Record<string, string[]> = {};
    for (const input of inputs) {
      const jobId = await createManualJob(client, input);
      steps[input.type] = [String(await runNextJobStep(client, jobId))];
      expect(await createManualJob(client, input)).toBe(jobId);
      for (;;) {
        const step = await runNextJobStep(client, jobId);
        if (step === null) break;
        steps[input.type].push(step);
      }
      const [job] = (await listRecentJobs(client)).filter(({ id }) => id === jobId);
      expect(job).toMatchObject({ status: 'COMPLETED', manual: true, nextStep: null });
    }
    expect(steps['rotate-acknowledgement']).toEqual(['prepare', 'execute', 'complete']);
    const reconciling = [
      'prepare',
      'reconciliation-header',
      'reconciliation-credits',
      'reconciliation-debits',
      'reconciliation-advices',
    ];
    expect(steps['reconcile-trustee']).toEqual([...reconciling, 'reconciliation-complete']);
    expect(steps['settle-overdue-settlements']).toEqual([
      ...reconciling,
      'preliminary-finalize',
      'mark-overdue',
      'overdue-complete',
    ]);
  });

  it('refuses to reconcile before a simulated payment has finished', async () => {
    const { client } = fixture;
    const { merchantId } = await client.partnership.findFirstOrThrow();
    const { id: bankAccountId } = await client.bankAccount.findFirstOrThrow();
    const payment = await createManualJob(client, {
      type: 'simulate-merchant-remittance',
      merchantId,
    });
    const reconciliation = await createManualJob(client, {
      type: 'reconcile-trustee',
      bankAccountId,
    });
    await expect(finishManualJob(client, reconciliation)).rejects.toThrow(
      'must complete before reconciliation',
    );
    await finishManualJob(client, payment);
    expect((await finishManualJob(client, reconciliation)).status).toBe('COMPLETED');
  });

  it('does not run jobs that belong to the scheduler', async () => {
    const { client } = fixture;
    const [task] = await selectDueScheduledTasks(client, new Date('2036-01-01T00:00:00.000Z'));
    await discoverScheduledJobs(client, [task]);
    await expect(runNextJobStep(client, task.jobId)).rejects.toThrow('belongs to the scheduler');
    await client.scheduledJobRun.delete({ where: { id: task.jobId } });
  });
});

describe('staff access', () => {
  const credentials = { username: 'presenter', password: 'a-long-enough-password' };

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  function deployment(env: Record<string, string>) {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('NODE_ENV', 'production');
    for (const name of ['GROUND_ENABLED', 'GROUND_USERNAME', 'GROUND_PASSWORD']) {
      vi.stubEnv(name, env[name]);
    }
    return groundMode().mode;
  }

  it('stays off without the switch or proper credentials', () => {
    const full = {
      GROUND_ENABLED: 'true',
      GROUND_USERNAME: credentials.username,
      GROUND_PASSWORD: credentials.password,
    };
    expect(deployment({})).toBe('off');
    expect(deployment({ ...full, GROUND_ENABLED: 'false' })).toBe('off');
    expect(deployment({ GROUND_ENABLED: 'true' })).toBe('off');
    expect(deployment({ ...full, GROUND_PASSWORD: 'x'.repeat(12) })).toBe('off');
    expect(deployment({ ...full, GROUND_PASSWORD: 'x'.repeat(13) })).toBe('shared');
    expect(deployment(full)).toBe('shared');
    vi.stubEnv('NODE_ENV', 'development');
    expect(groundMode().mode).toBe('local');
  });

  it('accepts only its own unexpired sessions', () => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret');
    const now = Date.now();
    const token = createGroundToken(credentials, now);
    const later = now + 13 * 60 * 60 * 1000;
    expect(verifyGroundToken(token, credentials, now)).toBe(true);
    expect(verifyGroundToken(token, credentials, later)).toBe(false);
    expect(verifyGroundToken(token.replace(/^\d+/, String(later * 2)), credentials, now)).toBe(
      false,
    );
    expect(verifyGroundToken(token, { ...credentials, password: 'changed-password-1' }, now)).toBe(
      false,
    );
    expect(verifyGroundToken(undefined, credentials, now)).toBe(false);
    expect(verifyGroundToken('nonsense', credentials, now)).toBe(false);
  });

  it('matches credentials exactly', () => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret');
    expect(matchesCredentials({ ...credentials }, credentials)).toBe(true);
    expect(matchesCredentials({ ...credentials, username: 'Presenter' }, credentials)).toBe(false);
    expect(matchesCredentials({ ...credentials, password: '' }, credentials)).toBe(false);
  });
});
