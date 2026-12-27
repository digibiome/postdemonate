import { OverdueRunStatus, ReconciliationRunStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import { formatTimestamp } from '@/domain/tags';
import type { ReconciliationPlan, ScheduledMatchingAdvice } from '@/services/banking/plan';
import type { BankingSide } from '@/services/banking/sides';
import {
  ACTIVE_JOB_STATUSES,
  completeJob,
  markJobRunning,
  markJobVerifying,
  setJobResult,
} from '@/repositories/scheduled-job';

/** What an overdue job stores in its run. Both directions have the same. */
export type OverdueWork = {
  side: BankingSide;
  /** The reconciliation that ran before, whose time decides what is late. */
  reconciliation: ReconciliationPlan['reconciliation'];
  overdueTags: string[];
};

export async function assertBankAccountReconciliationAvailable(
  client: Database,
  bankAccountId: number,
  jobId: string,
) {
  const activeReconciliation = await client.reconciliationRun.findFirst({
    where: {
      jobId: { not: jobId },
      status: { not: ReconciliationRunStatus.COMPLETED },
      job: { status: { in: ACTIVE_JOB_STATUSES } },
      reconciliation: { bankAccountId },
    },
    select: { jobId: true },
  });
  if (activeReconciliation !== null) {
    throw new Error(`Active reconciliation ${activeReconciliation.jobId} must complete first`);
  }
  const activeOverdue = await client.overdueRun.findFirst({
    where: {
      jobId: { not: jobId },
      status: { not: OverdueRunStatus.COMPLETED },
      job: { status: { in: ACTIVE_JOB_STATUSES } },
      preliminaryReconciliation: { bankAccountId },
    },
    select: { jobId: true },
  });
  if (activeOverdue !== null) {
    throw new Error(`Active overdue pipeline ${activeOverdue.jobId} must complete first`);
  }
}

/** Finds what is late, leaving out what the plan's reconciliation is about to pay in full. */
export async function prepareOverdueTags(
  client: Database,
  side: BankingSide,
  ownerId: number,
  scheduledAt: Date,
  advices: ScheduledMatchingAdvice[],
) {
  const paid = new Set(advices.filter(({ balance }) => balance === 0).map(({ tag }) => tag));
  const tags = await side.overdueAdviceTags(client, ownerId, scheduledAt);
  return tags.filter((tag) => !paid.has(tag));
}

/** Starts a job that uses a reconciliation another job has completed. */
export async function adoptPreliminaryReconciliation(
  client: Database,
  plan: ReconciliationPlan,
  jobId: string,
) {
  const { tag } = plan.reconciliation;
  const run = await client.reconciliationRun.findUnique({ where: { reconciliationTag: tag } });
  if (run?.status !== ReconciliationRunStatus.COMPLETED) {
    throw new Error(`Shared reconciliation ${tag} is not complete`);
  }
  await markJobRunning(client, jobId, new Date());
  await setJobResult(client, jobId, tag);
}

export async function recordOverdueRun(
  client: Database,
  { reconciliation, overdueTags }: OverdueWork,
  jobId: string,
  planJson: string,
) {
  const run = await client.overdueRun.upsert({
    where: { jobId },
    create: {
      jobId,
      preliminaryReconciliationTag: reconciliation.tag,
      planJson,
      expectedOverdueCount: overdueTags.length,
      status: OverdueRunStatus.PRELIMINARY_RECONCILIATION,
    },
    update: {},
  });
  if (
    run.preliminaryReconciliationTag !== reconciliation.tag ||
    run.planJson !== planJson ||
    run.expectedOverdueCount !== overdueTags.length
  ) {
    throw new Error(`Overdue run ${jobId} does not match its immutable plan`);
  }
}

/** Marks each late advice and its donations, and writes a notice of what is still owed. */
export async function markOverdue(
  client: Database,
  { side, reconciliation, overdueTags }: OverdueWork,
  jobId: string,
) {
  const { adviceStatus } = side;
  const scheduledAt = new Date(reconciliation.timestamp);
  await client.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.PRELIMINARY_RECONCILIATION },
    data: { status: OverdueRunStatus.MARKING_OVERDUE },
  });
  for (const tag of overdueTags) {
    const advice = await side.findAdvice(client, tag);
    if (advice === null) throw new Error(`${side.advice} ${tag} does not exist`);
    // Only an earlier attempt at this job can have written this notice. Its advice is then
    // already marked, or open again because the retry repeated the reconciliation.
    const noticeTag = `${side.noticePrefix}-${tag}-${formatTimestamp(scheduledAt)}-V0`;
    const notice = await side.findNotice(client, noticeTag);
    const isOpen = adviceStatus.open.includes(advice.status);
    const isMarked = notice !== null && advice.status === adviceStatus.overdue;
    if (advice.balance <= 0 || advice.dueBy >= scheduledAt || !(isOpen || isMarked)) {
      throw new Error(`${side.advice} ${tag} can not be marked overdue`);
    }
    if (notice === null) {
      await side.createNotice(client, {
        tag: noticeTag,
        adviceTag: tag,
        balance: advice.balance,
      });
    }
    await side.saveOverdueAdvice(client, tag);
  }
  await client.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.MARKING_OVERDUE },
    data: { status: OverdueRunStatus.VERIFYING },
  });
}

async function verifyOverdue(
  client: Database,
  { side, reconciliation, overdueTags }: OverdueWork,
  jobId: string,
) {
  const run = await client.overdueRun.findUnique({ where: { jobId } });
  if (run === null) throw new Error(`Overdue run ${jobId} is missing`);
  if (
    run.preliminaryReconciliationTag !== reconciliation.tag ||
    run.expectedOverdueCount !== overdueTags.length
  ) {
    throw new Error(`Overdue run ${jobId} does not match its plan`);
  }
  for (const tag of overdueTags) {
    const advice = await side.findAdvice(client, tag);
    if (advice === null || advice.status !== side.adviceStatus.overdue) {
      throw new Error(`${side.advice} ${tag} was not marked overdue`);
    }
    const notice = await side.latestNotice(client, tag);
    if (notice === null || notice.balance !== advice.balance) {
      throw new Error(`${side.advice} ${tag} is missing its supplementary notice`);
    }
  }
}

export async function completeOverdueJob(client: Database, work: OverdueWork, jobId: string) {
  await verifyOverdue(client, work, jobId);
  const completedAt = new Date();
  await client.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.VERIFYING },
    data: { status: OverdueRunStatus.COMPLETED, verifiedAt: completedAt, completedAt },
  });
  await markJobVerifying(client, jobId);
  await completeJob(client, jobId, () => verifyOverdue(client, work, jobId));
}
