import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  completeScheduledJob,
  discoverScheduledJobs,
  executeNonReconciliationJob,
  prepareScheduledJob,
} from '@/system/scheduling/jobs';
import { createScheduledTask } from '@/system/scheduling/types';
import { startDatabaseFixture } from '@/tests/integration/fixture';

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
        where: { partnerships: { some: {} } },
        orderBy: { id: 'asc' },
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
          await client.remittance.create({
            data: {
              tag,
              merchantId,
              amount: 5_000,
              balance: 5_000,
              count: 1,
              closedBy: createdAt,
              dueBy: scheduledAt,
              createdAt,
              closedAt: createdAt,
              status: 'CLOSED',
              openReason: 'SCHEDULED_ROTATION',
            },
          });
        }

        const task = createScheduledTask(
          { type: 'issue-merchant-remittance', merchantId },
          scheduledAt,
          `concurrent-${round}`,
        );
        const { jobId } = task;
        await discoverScheduledJobs(client, [task]);
        await prepareScheduledJob(client, jobId);
        // An attempt may fail and be retried, but none may spoil the result.
        await Promise.allSettled(
          Array.from({ length: ATTEMPTS }, () => executeNonReconciliationJob(client, jobId)),
        );
        await executeNonReconciliationJob(client, jobId);
        const job = await completeScheduledJob(client, jobId);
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
