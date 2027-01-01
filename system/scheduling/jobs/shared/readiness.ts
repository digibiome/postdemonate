import { ScheduledJobType, type ScheduledJobStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import { ACTIVE_JOB_STATUSES, FINISHED_JOB_STATUSES } from '@/repositories/scheduled-job';

// Checks that a job makes before it is planned. One that throws is tried again later.

async function findOtherJob(
  client: Database,
  where: {
    type: ScheduledJobType;
    entityKey: string;
    status: { in: ScheduledJobStatus[] } | { notIn: ScheduledJobStatus[] };
    id?: { not: string };
    scheduledAt?: { lt: Date } | { lte: Date };
  },
) {
  return await client.scheduledJobRun.findFirst({
    where,
    select: { id: true },
    orderBy: { scheduledAt: 'asc' },
  });
}

/** Jobs of one kind and entity are planned in the order they were due. */
export async function assertNoOlderJob(
  client: Database,
  type: ScheduledJobType,
  { jobId, entityKey, scheduledAt }: { jobId: string; entityKey: string; scheduledAt: string },
  name: string,
) {
  const older = await findOtherJob(client, {
    id: { not: jobId },
    type,
    entityKey,
    status: { notIn: FINISHED_JOB_STATUSES },
    scheduledAt: { lt: new Date(scheduledAt) },
  });
  if (older !== null) throw new Error(`Older ${name} job ${older.id} must complete first`);
}

export async function assertNoActiveReconciliation(
  client: Database,
  { jobId, entityKey }: { jobId: string; entityKey: string },
) {
  const active = await findOtherJob(client, {
    id: { not: jobId },
    type: ScheduledJobType.RECONCILIATION,
    entityKey,
    status: { in: ACTIVE_JOB_STATUSES },
  });
  if (active !== null) {
    throw new Error(`Active reconciliation job ${active.id} must complete first`);
  }
}

/** Reconciling before the simulated payments of the same minute would miss them. */
export async function assertPaymentsSimulated(
  client: Database,
  side: 'settlement' | 'remittance',
  entityId: number,
  scheduledAt: Date,
) {
  const simulation = await findOtherJob(client, {
    type:
      side === 'settlement'
        ? ScheduledJobType.SETTLEMENT_SIMULATION
        : ScheduledJobType.REMITTANCE_SIMULATION,
    entityKey: String(entityId),
    status: { notIn: FINISHED_JOB_STATUSES },
    scheduledAt: { lte: scheduledAt },
  });
  if (simulation !== null) {
    const name = side === 'settlement' ? 'Settlement' : 'Remittance';
    throw new Error(`${name} simulation job ${simulation.id} must complete before reconciliation`);
  }
}
