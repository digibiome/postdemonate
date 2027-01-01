import type { PrismaClient } from '@/database/resources/client';
import { ReconciliationRunStatus } from '@/database/resources/enums';
import { inTransaction, type Database, type Transaction } from '@/libraries/prisma';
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
import { lockRemittances } from '@/repositories/remittance';
import { log } from '@/system/telemetry';

// The steps of a reconciliation that a scheduled job runs. Each one changes nothing when it is
// repeated.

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

/** The states of a run whose payments are recorded. */
const RECORDED_STATUSES: ReconciliationRunStatus[] = [
  ReconciliationRunStatus.VERIFYING,
  ReconciliationRunStatus.COMPLETED,
];

/**
 * Makes the reconciliations of an account take turns, and refuses a plan that was made before
 * another one changed the account: it could count the same payment again.
 */
async function claimAccount(tx: Transaction, plan: ReconciliationPlan, jobId: string) {
  const { id, openingBalance, lastReconciliationTag } = plan.bankAccount;
  const { tag } = plan.reconciliation;
  await tx.$queryRaw`SELECT 1 FROM "BankAccount" WHERE "id" = ${id} FOR NO KEY UPDATE`;
  const account = await tx.bankAccount.findUniqueOrThrow({ where: { id } });
  const { status } = await findPlannedRun(tx, plan, jobId);
  const isRecorded = RECORDED_STATUSES.includes(status);
  // The states in between are from a release that saved the payments in separate steps.
  if (!isRecorded && status !== ReconciliationRunStatus.PREPARED) return;
  const isCurrent = isRecorded
    ? account.lastReconciliationTag === tag
    : account.balance === openingBalance &&
      (lastReconciliationTag === undefined ||
        account.lastReconciliationTag === lastReconciliationTag);
  if (!isCurrent) {
    throw new Error(`Bank account ${id} has changed since ${tag} was planned`);
  }
}

/**
 * Records the payments of both directions with everything they pay for, or nothing. A payment
 * that counts as matched while its remittance is still owed would never be looked at again.
 */
export async function recordPayments(
  client: PrismaClient,
  plan: ReconciliationPlan,
  jobId: string,
) {
  await inTransaction(client, async (tx) => {
    await claimAccount(tx, plan, jobId);
    await lockRemittances(tx, plan.credits.touchedAdviceTags);
    await recordSidePayments(tx, incoming, plan.credits, plan.reconciliation);
    await recordSidePayments(tx, outgoing, plan.debits, plan.reconciliation);
    await updateReconciledAdvices(tx, plan);
    await tx.reconciliationRun.updateMany({
      where: { jobId, status: { notIn: RECORDED_STATUSES } },
      data: { status: ReconciliationRunStatus.VERIFYING },
    });
  });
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
