import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadDemo } from '@/tests/integration/demos';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import {
  prepareJobPlan,
  runPhases,
  runPhaseTwiceAtOnce,
  scheduleJob,
} from '@/tests/integration/jobs';

describe.sequential('acknowledgement rotation', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeEach(async () => {
    fixture = await startDatabaseFixture();
  });

  afterEach(async () => {
    await fixture?.dispose();
  });

  it('opens one report and one remittance, however often its steps repeat', async () => {
    const { client } = fixture;
    const { partnershipId } = await loadDemo(client, 'mcgyver');
    const jobId = await scheduleJob(
      client,
      { type: 'rotate-acknowledgement', partnershipId },
      '2027-01-01T01:00:00.000Z',
    );
    await prepareJobPlan(client, jobId, 'rotate-acknowledgement');
    await runPhaseTwiceAtOnce(client, jobId, 'execute');
    await runPhases(client, jobId, ['execute', 'complete', 'complete']);

    expect({
      acknowledgements: await client.acknowledgement.count({ where: { scheduledJobId: jobId } }),
      remittances: await client.remittance.count({ where: { scheduledJobId: jobId } }),
      open: await client.acknowledgement.count({ where: { partnershipId, status: 'OPEN' } }),
    }).toEqual({ acknowledgements: 1, remittances: 1, open: 1 });
  });
});
