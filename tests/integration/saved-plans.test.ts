import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { JOB_DEFINITIONS } from '@/system/scheduling/jobs';
import { prepareJob } from '@/system/scheduling/queue/run';
import { parseScheduledJobPlan } from '@/system/scheduling/queue/plans';
import { loadTrusteeAccount } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import { readJob, scheduleJob } from '@/tests/integration/jobs';
// Written by the version before the plans were described by schemas (6197fc2). Don't regenerate
// it: jobs that were planned before a deploy still have to run after it.
import savedPlans from '@/tests/integration/saved-plans.json';

describe('plans saved by an earlier version', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it('has one for every job', () => {
    expect(Object.keys(savedPlans).sort()).toEqual(JOB_DEFINITIONS.map(({ type }) => type).sort());
  });

  it.each(Object.entries(savedPlans))('reads all of %s', (_type, plan) => {
    expect(parseScheduledJobPlan(JSON.stringify(plan))).toEqual(plan);
  });

  it('reads a reconciliation from before counted payments were recorded', () => {
    const plan = structuredClone(savedPlans['reconcile-trustee']);
    const sides: { counted?: number[] }[] = [
      plan.reconciliation.credits,
      plan.reconciliation.debits,
    ];
    for (const side of sides) delete side.counted;
    expect(parseScheduledJobPlan(JSON.stringify(plan))).toEqual(plan);
  });

  it('keeps the stored text of a plan, whatever the order of its fields', async () => {
    const { client } = fixture;
    const { id: bankAccountId } = await loadTrusteeAccount(client);
    const jobId = await scheduleJob(
      client,
      { type: 'reconcile-trustee', bankAccountId },
      '2027-01-03T05:00:00.000Z',
    );
    const { reconciliation, ...rest } = savedPlans['reconcile-trustee'];
    const planJson = JSON.stringify({ reconciliation, later: true, ...rest });
    await client.scheduledJobRun.update({ where: { id: jobId }, data: { planJson } });
    await prepareJob(jobId, client);
    expect(await readJob(client, jobId)).toMatchObject({ status: 'PREPARED', planJson });
  });

  it('refuses a type that no job has', () => {
    expect(() => parseScheduledJobPlan('{"version":1,"type":"unknown"}')).toThrow(
      'Unknown persisted scheduled job plan type',
    );
  });
});
