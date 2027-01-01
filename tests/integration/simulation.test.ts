import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { prepareJob } from '@/system/scheduling/queue/run';
import { loadDemo, loadTrusteeAccount } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import {
  prepareJobPlan,
  readJob,
  runPhases,
  runPhaseTwiceAtOnce,
  scheduleJob,
} from '@/tests/integration/jobs';
import { createIssuedRemittance } from '@/tests/integration/remittances';

describe.sequential('simulated bank payments', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  it('completes without payments when the shop owes nothing', async () => {
    const { client } = fixture;
    const { merchantId } = await loadDemo(client, 'chris');
    const jobId = await scheduleJob(
      client,
      { type: 'simulate-merchant-remittance', merchantId },
      '2027-01-01T00:02:00.000Z',
    );
    const { items } = await prepareJobPlan(client, jobId, 'simulate-merchant-remittance');
    expect(items).toEqual([]);
    await runPhases(client, jobId, ['execute', 'complete']);
    expect(await readJob(client, jobId)).toMatchObject({
      status: 'COMPLETED',
      resultKey: 'credits:0',
    });
  });

  it('pays a remittance once, however often its steps repeat', async () => {
    const { client } = fixture;
    const { merchantId } = await loadDemo(client, 'mcgyver');
    const { tag } = await createIssuedRemittance(client, {
      tag: 'REM-KUL-MCG-7000001-V0',
      amount: 12_345,
      createdAt: new Date('2027-01-01T00:00:00.000Z'),
      dueBy: new Date('2027-01-02T00:00:00.000Z'),
    });
    const jobId = await scheduleJob(
      client,
      { type: 'simulate-merchant-remittance', merchantId },
      '2027-01-01T00:03:00.000Z',
    );
    await prepareJobPlan(client, jobId, 'simulate-merchant-remittance');
    await runPhaseTwiceAtOnce(client, jobId, 'execute');
    await runPhases(client, jobId, ['execute', 'complete']);
    expect(await client.credit.findMany({ where: { simulationKey: tag } })).toMatchObject([
      { amount: 12_345 },
    ]);
  });

  it('refuses a damaged plan and leaves it as it was', async () => {
    const { client } = fixture;
    const { id: bankAccountId } = await loadTrusteeAccount(client);
    const jobId = await scheduleJob(
      client,
      { type: 'simulate-trustee-settlement', bankAccountId },
      '2027-01-01T00:01:00.000Z',
    );
    const planJson = '{"version":1,"type":"simulate-trustee-settlement"}';
    await client.scheduledJobRun.update({ where: { id: jobId }, data: { planJson } });
    await expect(prepareJob(jobId, client)).rejects.toThrow(
      'Invalid simulate-trustee-settlement plan',
    );
    expect(await readJob(client, jobId)).toMatchObject({
      planJson,
      failureCount: 1,
      lastError: expect.stringContaining('Invalid simulate-trustee-settlement plan'),
    });
  });
});
