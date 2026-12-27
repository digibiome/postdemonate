import { ScheduledJobStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';

export const MAX_SCHEDULED_JOB_FAILURES = 5;

export const FINISHED_JOB_STATUSES: ScheduledJobStatus[] = [
  ScheduledJobStatus.COMPLETED,
  ScheduledJobStatus.FAILED,
];

export const ACTIVE_JOB_STATUSES: ScheduledJobStatus[] = [
  ScheduledJobStatus.RUNNING,
  ScheduledJobStatus.VERIFYING,
];

// Each change applies only to a job in the status before it, so a repeated step changes nothing.

export async function markJobRunning(client: Database, jobId: string, startedAt: Date) {
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.PREPARED },
    data: { status: ScheduledJobStatus.RUNNING, startedAt },
  });
}

/** Stores the key of what the job produced. Every attempt has to produce the same. */
export async function setJobResult(client: Database, jobId: string, resultKey: string) {
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, resultKey: null },
    data: { resultKey },
  });
  const job = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (job.resultKey !== resultKey) throw new Error(`Scheduled job ${jobId} result key changed`);
}

export async function markJobVerifying(client: Database, jobId: string) {
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.RUNNING },
    data: { status: ScheduledJobStatus.VERIFYING },
  });
}

/** Completes a job whose result is verified, and verifies it once more afterwards. */
export async function completeJob(client: Database, jobId: string, verify: () => Promise<unknown>) {
  await verify();
  const completedAt = new Date();
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.VERIFYING },
    data: {
      status: ScheduledJobStatus.COMPLETED,
      verifiedAt: completedAt,
      completedAt,
      lastError: null,
    },
  });
  const { status } = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (status !== ScheduledJobStatus.COMPLETED) {
    throw new Error(`Scheduled job ${jobId} did not persist completion`);
  }
  await verify();
}

/** Counts a failed step. After too many of them the job is given up. */
export async function recordJobFailure(client: Database, jobId: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const result = await client.scheduledJobRun.update({
    where: { id: jobId },
    data: { failureCount: { increment: 1 }, lastError: message.slice(0, 4_000) },
    select: { type: true, status: true, failureCount: true },
  });
  const terminalFailure = result.failureCount >= MAX_SCHEDULED_JOB_FAILURES;
  if (terminalFailure) {
    await client.scheduledJobRun.updateMany({
      where: { id: jobId, status: { notIn: FINISHED_JOB_STATUSES } },
      data: { status: ScheduledJobStatus.FAILED },
    });
  }
  console.error(
    JSON.stringify({
      message: 'scheduled job step failed',
      jobId,
      type: result.type,
      phase: result.status,
      failureCount: result.failureCount,
      terminalFailure,
      verificationError: message,
      expectedCounts: null,
      actualCounts: null,
    }),
  );
}
