import {
  DonationStatus,
  OverdueRunStatus,
  ReconciliationRunStatus,
  RemittanceStatus,
  ScheduledJobStatus,
  SettlementStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { formatTimestamp } from '@/domain/tags';
import type { ReconciliationPlan, ScheduledMatchingAdvice } from '@/services/banking/types';

export type CollectOverdueRemittancesPlan = {
  version: 1;
  type: 'collect-overdue-remittances';
  bankAccountId: number;
  preliminaryReconciliation: ReconciliationPlan;
  /** Another job of the same minute and account already ran this reconciliation. */
  sharesReconciliation?: boolean;
  overdueRemittanceTags: string[];
};

export type SettleOverdueSettlementsPlan = {
  version: 1;
  type: 'settle-overdue-settlements';
  preliminaryReconciliation: ReconciliationPlan;
  sharesReconciliation?: boolean;
  overdueSettlementTags: string[];
};

export type OverduePipelinePlan = CollectOverdueRemittancesPlan | SettleOverdueSettlementsPlan;

const OPEN_REMITTANCE_STATUSES = [
  RemittanceStatus.ISSUED,
  RemittanceStatus.PARTIAL,
  RemittanceStatus.INCOMPLETE,
] as const;

const OPEN_SETTLEMENT_STATUSES = [
  SettlementStatus.SCHEDULED,
  SettlementStatus.PARTIAL,
  SettlementStatus.INCOMPLETE,
] as const;

const ACTIVE_JOB_STATUSES = [ScheduledJobStatus.RUNNING, ScheduledJobStatus.VERIFYING] as const;

export async function assertBankAccountReconciliationAvailable(
  tx: TransactionClient,
  bankAccountId: number,
  jobId: string,
) {
  const activeReconciliation = await tx.reconciliationRun.findFirst({
    where: {
      jobId: { not: jobId },
      status: { not: ReconciliationRunStatus.COMPLETED },
      job: { status: { in: [...ACTIVE_JOB_STATUSES] } },
      reconciliation: { bankAccountId },
    },
    select: { jobId: true },
  });
  if (activeReconciliation !== null) {
    throw new Error(`Active reconciliation ${activeReconciliation.jobId} must complete first`);
  }
  const activeOverdue = await tx.overdueRun.findFirst({
    where: {
      jobId: { not: jobId },
      status: { not: OverdueRunStatus.COMPLETED },
      job: { status: { in: [...ACTIVE_JOB_STATUSES] } },
      preliminaryReconciliation: { bankAccountId },
    },
    select: { jobId: true },
  });
  if (activeOverdue !== null) {
    throw new Error(`Active overdue pipeline ${activeOverdue.jobId} must complete first`);
  }
}

export async function prepareOverdueRemittanceTags(
  tx: TransactionClient,
  merchantId: number,
  scheduledAt: Date,
) {
  const remittances = await tx.remittance.findMany({
    where: {
      merchantId,
      balance: { gt: 0 },
      dueBy: { lt: scheduledAt },
      status: { in: [...OPEN_REMITTANCE_STATUSES] },
    },
    orderBy: { tag: 'asc' },
    select: { tag: true },
  });
  return remittances.map(({ tag }) => tag);
}

export async function prepareOverdueSettlementTags(
  tx: TransactionClient,
  bankAccountId: number,
  scheduledAt: Date,
) {
  const settlements = await tx.settlement.findMany({
    where: {
      trusteeAccountId: bankAccountId,
      balance: { gt: 0 },
      dueBy: { lt: scheduledAt },
      status: { in: [...OPEN_SETTLEMENT_STATUSES] },
    },
    orderBy: { tag: 'asc' },
    select: { tag: true },
  });
  return settlements.map(({ tag }) => tag);
}

function supplementaryRemittanceTag(remittanceTag: string, scheduledAt: Date) {
  return `RMD-${remittanceTag}-${formatTimestamp(scheduledAt)}-V0`;
}

function supplementarySettlementTag(settlementTag: string, scheduledAt: Date) {
  return `SMD-${settlementTag}-${formatTimestamp(scheduledAt)}-V0`;
}

/** Leaves out advices that the plan's reconciliation is about to pay in full. */
export function withoutPaidAdvices(tags: string[], advices: ScheduledMatchingAdvice[]) {
  const paid = new Set(advices.filter(({ balance }) => balance === 0).map(({ tag }) => tag));
  return tags.filter((tag) => !paid.has(tag));
}

/** Starts a job that uses a reconciliation another job has completed. */
export async function adoptPreliminaryReconciliation(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId: string,
) {
  const { tag } = plan.reconciliation;
  const run = await tx.reconciliationRun.findUnique({ where: { reconciliationTag: tag } });
  if (run?.status !== ReconciliationRunStatus.COMPLETED) {
    throw new Error(`Shared reconciliation ${tag} is not complete`);
  }
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.PREPARED },
    data: { status: ScheduledJobStatus.RUNNING, startedAt: new Date(), resultKey: tag },
  });
}

export async function recordOverdueRun(
  tx: TransactionClient,
  jobId: string,
  planJson: string,
  preliminaryReconciliationTag: string,
  expectedOverdueCount: number,
) {
  const run = await tx.overdueRun.upsert({
    where: { jobId },
    create: {
      jobId,
      preliminaryReconciliationTag,
      planJson,
      expectedOverdueCount,
      status: OverdueRunStatus.PRELIMINARY_RECONCILIATION,
    },
    update: {},
  });
  if (
    run.preliminaryReconciliationTag !== preliminaryReconciliationTag ||
    run.planJson !== planJson ||
    run.expectedOverdueCount !== expectedOverdueCount
  ) {
    throw new Error(`Overdue run ${jobId} does not match its immutable plan`);
  }
}

export async function markOverdueRemittances(
  tx: TransactionClient,
  plan: CollectOverdueRemittancesPlan,
  jobId: string,
) {
  const scheduledAt = new Date(plan.preliminaryReconciliation.reconciliation.timestamp);
  await tx.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.PRELIMINARY_RECONCILIATION },
    data: { status: OverdueRunStatus.MARKING_OVERDUE },
  });
  for (const tag of plan.overdueRemittanceTags) {
    const remittance = await tx.remittance.findUnique({ where: { tag } });
    if (remittance === null) throw new Error(`Remittance ${tag} does not exist`);
    // Only an earlier attempt at this job can have written this notice. Its remittance is then
    // already marked, or open again because the retry repeated the reconciliation.
    const supplementaryTag = supplementaryRemittanceTag(tag, scheduledAt);
    const supplementary = await tx.remittanceSupplementary.findUnique({
      where: { tag: supplementaryTag },
    });
    const isOpen = OPEN_REMITTANCE_STATUSES.includes(
      remittance.status as (typeof OPEN_REMITTANCE_STATUSES)[number],
    );
    const isMarked = supplementary !== null && remittance.status === RemittanceStatus.DELAYED;
    if (remittance.balance <= 0 || remittance.dueBy >= scheduledAt || !(isOpen || isMarked)) {
      throw new Error(`Remittance ${tag} is not eligible for overdue collection`);
    }
    if (supplementary === null) {
      await tx.remittanceSupplementary.create({
        data: {
          tag: supplementaryTag,
          remittanceTag: tag,
          balance: remittance.balance,
        },
      });
    }
    await tx.remittance.update({
      where: { tag },
      data: { status: RemittanceStatus.DELAYED },
    });
    await tx.donation.updateMany({
      where: {
        acknowledgement: { remittanceTag: tag },
        status: { in: [DonationStatus.ACKNOWLEDGED, DonationStatus.ISSUED] },
      },
      data: { status: DonationStatus.DELAYED },
    });
  }
  await tx.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.MARKING_OVERDUE },
    data: { status: OverdueRunStatus.VERIFYING },
  });
}

export async function markOverdueSettlements(
  tx: TransactionClient,
  plan: SettleOverdueSettlementsPlan,
  jobId: string,
) {
  const scheduledAt = new Date(plan.preliminaryReconciliation.reconciliation.timestamp);
  await tx.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.PRELIMINARY_RECONCILIATION },
    data: { status: OverdueRunStatus.MARKING_OVERDUE },
  });
  for (const tag of plan.overdueSettlementTags) {
    const settlement = await tx.settlement.findUnique({ where: { tag } });
    if (settlement === null) throw new Error(`Settlement ${tag} does not exist`);
    // Only an earlier attempt at this job can have written this notice. Its settlement is then
    // already marked, or open again because the retry repeated the reconciliation.
    const supplementaryTag = supplementarySettlementTag(tag, scheduledAt);
    const supplementary = await tx.settlementSupplementary.findUnique({
      where: { tag: supplementaryTag },
    });
    const isOpen = OPEN_SETTLEMENT_STATUSES.includes(
      settlement.status as (typeof OPEN_SETTLEMENT_STATUSES)[number],
    );
    const isMarked = supplementary !== null && settlement.status === SettlementStatus.PENDING;
    if (settlement.balance <= 0 || settlement.dueBy >= scheduledAt || !(isOpen || isMarked)) {
      throw new Error(`Settlement ${tag} is not eligible for overdue settlement`);
    }
    if (supplementary === null) {
      await tx.settlementSupplementary.create({
        data: {
          tag: supplementaryTag,
          settlementTag: tag,
          balance: settlement.balance,
        },
      });
    }
    await tx.settlement.update({
      where: { tag },
      data: { status: SettlementStatus.PENDING },
    });
    await tx.donation.updateMany({
      where: {
        settlementTag: tag,
        status: DonationStatus.SCHEDULED,
      },
      data: { status: DonationStatus.PENDING },
    });
  }
  await tx.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.MARKING_OVERDUE },
    data: { status: OverdueRunStatus.VERIFYING },
  });
}

export async function verifyOverduePipelineResult(
  tx: TransactionClient,
  plan: OverduePipelinePlan,
  jobId: string,
) {
  const run = await tx.overdueRun.findUnique({ where: { jobId } });
  if (run === null) throw new Error(`Overdue run ${jobId} is missing`);
  const expectedCount =
    plan.type === 'collect-overdue-remittances'
      ? plan.overdueRemittanceTags.length
      : plan.overdueSettlementTags.length;
  if (
    run.preliminaryReconciliationTag !== plan.preliminaryReconciliation.reconciliation.tag ||
    run.expectedOverdueCount !== expectedCount
  ) {
    throw new Error(`Overdue run ${jobId} does not match its plan`);
  }
  if (plan.type === 'collect-overdue-remittances') {
    for (const tag of plan.overdueRemittanceTags) {
      const remittance = await tx.remittance.findUnique({ where: { tag } });
      if (remittance === null || remittance.status !== RemittanceStatus.DELAYED) {
        throw new Error(`Remittance ${tag} was not marked overdue`);
      }
      const supplementary = await tx.remittanceSupplementary.findFirst({
        where: { remittanceTag: tag },
        orderBy: { createdAt: 'desc' },
      });
      if (supplementary === null || supplementary.balance !== remittance.balance) {
        throw new Error(`Remittance ${tag} is missing its supplementary notice`);
      }
    }
    return;
  }
  for (const tag of plan.overdueSettlementTags) {
    const settlement = await tx.settlement.findUnique({ where: { tag } });
    if (settlement === null || settlement.status !== SettlementStatus.PENDING) {
      throw new Error(`Settlement ${tag} was not marked overdue`);
    }
    const supplementary = await tx.settlementSupplementary.findFirst({
      where: { settlementTag: tag },
      orderBy: { createdAt: 'desc' },
    });
    if (supplementary === null || supplementary.balance !== settlement.balance) {
      throw new Error(`Settlement ${tag} is missing its supplementary notice`);
    }
  }
}

export async function completeOverduePipelineJob(
  tx: TransactionClient,
  plan: OverduePipelinePlan,
  jobId: string,
) {
  await verifyOverduePipelineResult(tx, plan, jobId);
  const completedAt = new Date();
  await tx.overdueRun.updateMany({
    where: { jobId, status: OverdueRunStatus.VERIFYING },
    data: {
      status: OverdueRunStatus.COMPLETED,
      verifiedAt: completedAt,
      completedAt,
    },
  });
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.RUNNING },
    data: { status: ScheduledJobStatus.VERIFYING, verifiedAt: completedAt },
  });
  await verifyOverduePipelineResult(tx, plan, jobId);
  await tx.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.VERIFYING },
    data: {
      status: ScheduledJobStatus.COMPLETED,
      completedAt,
      lastError: null,
    },
  });
}
