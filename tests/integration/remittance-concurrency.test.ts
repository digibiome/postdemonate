import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prepareJob, runJobPhase } from '@/system/scheduling/queue/run';
import { startDatabaseFixture } from '@/tests/integration/fixture';
import { readJob, runPhases, scheduleJob } from '@/tests/integration/jobs';
import { createClosedRemittance } from '@/tests/integration/remittances';

const ROUNDS = 40;
const ATTEMPTS = 4;

describe.sequential('simultaneous attempts at one remittance job', () => {
  let fixture: Awaited<ReturnType<typeof startDatabaseFixture>>;

  beforeAll(async () => {
    fixture = await startDatabaseFixture();
  });

  afterAll(async () => {
    await fixture?.dispose();
  });

  it.each([
    { sources: 1, year: 2036 },
    { sources: 2, year: 2037 },
  ])(
    'issues $sources closed remittance(s) exactly once',
    async ({ sources, year }) => {
      const { client } = fixture;
      const { id: merchantId, tag: merchantTag } = await client.merchant.findFirstOrThrow({
        where: { partnerships: { some: { demoJourneys: { some: { key: 'besco' } } } } },
      });

      for (let round = 0; round < ROUNDS; round += 1) {
        const scheduledAt = new Date(Date.UTC(year, 0, 1 + round, 11));
        const tags = Array.from(
          { length: sources },
          (_, index) =>
            `REM-KUL-${merchantTag}-${year}${String(round).padStart(3, '0')}${index}-V0`,
        );
        for (const [index, tag] of tags.entries()) {
          const createdAt = new Date(scheduledAt.getTime() - (index + 1) * 60_000);
          await createClosedRemittance(client, {
            tag,
            journey: 'besco',
            amount: 5_000,
            createdAt,
            dueBy: scheduledAt,
          });
        }

        const jobId = await scheduleJob(
          client,
          { type: 'issue-merchant-remittance', merchantId },
          scheduledAt,
        );
        await prepareJob(jobId, client);
        // An attempt may fail and be retried, but none may spoil the result.
        await Promise.allSettled(
          Array.from({ length: ATTEMPTS }, () => runJobPhase(jobId, 'execute', client)),
        );
        await runPhases(client, jobId, ['execute', 'complete']);
        const job = await readJob(client, jobId);
        expect(job.status).toBe('COMPLETED');

        const issued = await client.remittance.findMany({
          where: { OR: [{ tag: { in: tags } }, { scheduledJobId: jobId }], status: 'ISSUED' },
        });
        expect(issued.map(({ tag }) => tag)).toEqual([job.resultKey]);
        expect(
          await client.remittance.count({ where: { tag: { in: tags }, status: 'CLOSED' } }),
        ).toBe(0);
      }
    },
    60_000,
  );
});
