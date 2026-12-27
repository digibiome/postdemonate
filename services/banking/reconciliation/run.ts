import { ReconciliationRunStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import type { ReconciliationPlan } from '@/services/banking/plan';
import {
  recordReconciliationHeader,
  recordSidePayments,
  updateReconciledAdvices,
  verifyReconciliationResult,
} from '@/services/banking/reconciliation';
import { incoming, outgoing } from '@/services/banking/sides';
import {
  completeJob,
  markJobRunning,
  markJobVerifying,
  setJobResult,
} from '@/repositories/scheduled-job';
import { log } from '@/system/telemetry';

// The steps of a reconciliation that a scheduled job runs. Each one moves the run to its next
// status, and changes nothing when it is repeated.

/** The numbers of payments that a run stores from its plan. */
function plannedCounts({ credits, debits }: ReconciliationPlan) {
  return {
    matchedCredits: credits.matched.length,
    unmatchedCredits: credits.unmatched.length,
    matchedDebits: debits.matched.length,
    unmatchedDebits: debits.unmatched.length,
  };
}

async function findPlannedRun(client: Database, plan: ReconciliationPlan, jobId: string) {
  const run = await client.reconciliationRun.findUnique({ where: { jobId } });
  const planned = plannedCounts(plan);
  if (
    run === null ||
    run.reconciliationTag !== plan.reconciliation.tag ||
    run.expectedMatchedCredits !== planned.matchedCredits ||
    run.expectedUnmatchedCredits !== planned.unmatchedCredits ||
    run.expectedMatchedDebits !== planned.matchedDebits ||
    run.expectedUnmatchedDebits !== planned.unmatchedDebits
  ) {
    throw new Error(`Reconciliation run ${jobId} does not match its plan`);
  }
  return run;
}

async function moveRun(
  client: Database,
  jobId: string,
  from: ReconciliationRunStatus,
  to: ReconciliationRunStatus,
) {
  await client.reconciliationRun.updateMany({
    where: { jobId, status: from },
    data: { status: to },
  });
}

export async function startReconciliationRun(
  client: Database,
  plan: ReconciliationPlan,
  jobId: string,
  planJson: string,
) {
  const { tag, timestamp } = plan.reconciliation;
  await recordReconciliationHeader(client, plan);
  const planned = plannedCounts(plan);
  await client.reconciliationRun.upsert({
    where: { jobId },
    create: {
      jobId,
      reconciliationTag: tag,
      planJson,
      expectedMatchedCredits: planned.matchedCredits,
      expectedUnmatchedCredits: planned.unmatchedCredits,
      expectedMatchedDebits: planned.matchedDebits,
      expectedUnmatchedDebits: planned.unmatchedDebits,
    },
    update: {},
  });
  const run = await findPlannedRun(client, plan, jobId);
  if (run.planJson !== planJson) {
    throw new Error(`Reconciliation run ${jobId} does not match its plan`);
  }
  await markJobRunning(client, jobId, new Date(timestamp));
  await setJobResult(client, jobId, tag);
}

export async function recordCredits(client: Database, plan: ReconciliationPlan, jobId: string) {
  const { PREPARED, RECORDING_CREDITS, RECORDING_DEBITS } = ReconciliationRunStatus;
  await moveRun(client, jobId, PREPARED, RECORDING_CREDITS);
  await recordSidePayments(client, incoming, plan.credits, plan.reconciliation);
  await moveRun(client, jobId, RECORDING_CREDITS, RECORDING_DEBITS);
}

export async function recordDebits(client: Database, plan: ReconciliationPlan, jobId: string) {
  const { RECORDING_DEBITS, UPDATING_ADVICES } = ReconciliationRunStatus;
  await recordSidePayments(client, outgoing, plan.debits, plan.reconciliation);
  await moveRun(client, jobId, RECORDING_DEBITS, UPDATING_ADVICES);
}

export async function updateAdvices(client: Database, plan: ReconciliationPlan, jobId: string) {
  const { UPDATING_ADVICES, VERIFYING } = ReconciliationRunStatus;
  await updateReconciledAdvices(client, plan);
  await moveRun(client, jobId, UPDATING_ADVICES, VERIFYING);
}

async function verifyRun(client: Database, plan: ReconciliationPlan, jobId: string) {
  const actualCounts = await verifyReconciliationResult(client, plan);
  const run = await findPlannedRun(client, plan, jobId);
  const job = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  log.info('reconciliation result verified', {
    jobId,
    type: job.type,
    phase: run.status,
    failureCount: job.failureCount,
    expectedCounts: plannedCounts(plan),
    actualCounts,
    verificationErrors: [],
  });
}

/** Finishes the reconciliation. The job itself may have more to do. */
export async function completeReconciliationRun(
  client: Database,
  plan: ReconciliationPlan,
  jobId: string,
) {
  await verifyRun(client, plan, jobId);
  const completedAt = new Date();
  await client.reconciliationRun.updateMany({
    where: { jobId, status: ReconciliationRunStatus.VERIFYING },
    data: { status: ReconciliationRunStatus.COMPLETED, verifiedAt: completedAt, completedAt },
  });
  const run = await client.reconciliationRun.findUniqueOrThrow({ where: { jobId } });
  if (run.status !== ReconciliationRunStatus.COMPLETED) {
    throw new Error(`Reconciliation run ${jobId} did not persist completion`);
  }
}

/** Finishes a job that only reconciles. */
export async function completeReconciliationJob(
  client: Database,
  plan: ReconciliationPlan,
  jobId: string,
) {
  await completeReconciliationRun(client, plan, jobId);
  await markJobVerifying(client, jobId);
  await completeJob(client, jobId, () => verifyRun(client, plan, jobId));
}
