import {
  AcknowledgementStatus,
  ReconciliationRunStatus,
  RemittanceStatus,
  ScheduledJobStatus,
  ScheduledJobType,
} from '@/database/resources/enums';
import type { PrismaClient } from '@/database/resources/client';
import { inTransaction, type Database } from '@/libraries/prisma';
import { resolveMerchantTrusteeAccount } from '@/domain/verification/banking';
import {
  assertBankAccountReconciliationAvailable,
  prepareOverdueRemittanceTags,
  prepareOverdueSettlementTags,
  withoutPaidAdvices,
  type CollectOverdueRemittancesPlan,
  type SettleOverdueSettlementsPlan,
} from '@/services/banking/overdue';
import { prepareReconciliation } from '@/services/banking/reconciliation';
import type { ReconciliationPlan } from '@/services/banking/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { fillAcknowledgement } from '@/services/collection/generation';
import {
  ensureOpenRemittance,
  issueMerchantRemittance,
  prepareMerchantRemittanceIssuance,
  verifyMerchantRemittanceIssuance,
} from '@/services/collection/remittance';
import type { RemittanceIssuancePlanData } from '@/services/collection/types';
import {
  issueCharitySettlements,
  prepareCharitySettlementIssuance,
  verifyCharitySettlementIssuance,
} from '@/services/delivery/settlement';
import type { SettlementIssuancePlanData } from '@/services/delivery/types';
import {
  recordMerchantInboundRemittances,
  type MerchantRemittanceSimulationItem,
} from '@/system/simulation/merchant';
import {
  recordTrusteeOutboundSettlements,
  type TrusteeSettlementSimulationItem,
} from '@/system/simulation/trustee';
import {
  getScheduledJobType,
  parseScheduledJobInput,
  serializeScheduledJobInput,
  type ScheduledJobInputV1,
  type ScheduledTask,
} from '@/system/scheduling/types';

export type AcknowledgementRotationPlan = {
  version: 1;
  type: 'rotate-acknowledgement';
  priorAcknowledgementTags: string[];
  priorRemittanceTags: string[];
};

/** Jobs prepared before the plan described the whole issuance recorded only the sources. */
export type RemittanceIssuancePlan = Pick<RemittanceIssuancePlanData, 'sourceRemittanceTags'> &
  Partial<RemittanceIssuancePlanData> & {
    version: 1;
    type: 'issue-merchant-remittance';
  };

export type MerchantSimulationPlan = {
  version: 1;
  type: 'simulate-merchant-remittance';
  items: MerchantRemittanceSimulationItem[];
};

export type ReconciliationJobPlan = {
  version: 1;
  type: 'reconcile-trustee';
  reconciliation: ReconciliationPlan;
};

export type SettlementSimulationPlan = {
  version: 1;
  type: 'simulate-trustee-settlement';
  items: TrusteeSettlementSimulationItem[];
};

export type SettlementIssuancePlan = SettlementIssuancePlanData & {
  version: 1;
  type: 'issue-trustee-settlements';
};

export type CollectOverdueRemittancesJobPlan = CollectOverdueRemittancesPlan;
export type SettleOverdueSettlementsJobPlan = SettleOverdueSettlementsPlan;

export type ScheduledJobPlan =
  | AcknowledgementRotationPlan
  | RemittanceIssuancePlan
  | MerchantSimulationPlan
  | ReconciliationJobPlan
  | CollectOverdueRemittancesJobPlan
  | SettlementIssuancePlan
  | SettlementSimulationPlan
  | SettleOverdueSettlementsJobPlan;

function stableJson(value: unknown) {
  return JSON.stringify(value);
}

function assertPlanShape(plan: Partial<ScheduledJobPlan>): asserts plan is ScheduledJobPlan {
  if (plan.version !== 1 || typeof plan.type !== 'string') {
    throw new Error('Invalid persisted scheduled job plan');
  }
  switch (plan.type) {
    case 'rotate-acknowledgement':
      if (
        !Array.isArray(plan.priorAcknowledgementTags) ||
        !Array.isArray(plan.priorRemittanceTags)
      ) {
        throw new Error('Invalid acknowledgement rotation plan');
      }
      return;
    case 'issue-merchant-remittance':
      if (
        !Array.isArray(plan.sourceRemittanceTags) ||
        (plan.supersedingRemittance !== undefined &&
          (typeof plan.supersedingRemittance?.tag !== 'string' ||
            typeof plan.supersedingRemittance.dueBy !== 'string' ||
            typeof plan.issuedAt !== 'string' ||
            typeof plan.scheduledJobId !== 'string' ||
            !Number.isInteger(plan.merchantId)))
      ) {
        throw new Error('Invalid remittance issuance plan');
      }
      return;
    case 'simulate-merchant-remittance':
    case 'simulate-trustee-settlement':
      if (!Array.isArray(plan.items)) throw new Error('Invalid simulation plan');
      return;
    case 'issue-trustee-settlements':
      if (
        !Number.isInteger(plan.bankAccountId) ||
        !Array.isArray(plan.advices) ||
        (plan.paymentSchedule !== null && typeof plan.paymentSchedule !== 'object') ||
        (plan.paymentSchedule === null && plan.advices.length !== 0) ||
        plan.advices.some(
          (advice) =>
            typeof advice !== 'object' ||
            advice === null ||
            typeof advice.tag !== 'string' ||
            !Array.isArray(advice.donationIds) ||
            !Array.isArray(advice.remittanceTags),
        )
      ) {
        throw new Error('Invalid settlement issuance plan');
      }
      return;
    case 'reconcile-trustee':
      if (typeof plan.reconciliation !== 'object' || plan.reconciliation === null) {
        throw new Error('Invalid reconciliation plan');
      }
      return;
    case 'collect-overdue-remittances':
      if (
        !Number.isInteger(plan.bankAccountId) ||
        typeof plan.preliminaryReconciliation !== 'object' ||
        plan.preliminaryReconciliation === null ||
        !Array.isArray(plan.overdueRemittanceTags)
      ) {
        throw new Error('Invalid overdue remittance collection plan');
      }
      return;
    case 'settle-overdue-settlements':
      if (
        typeof plan.preliminaryReconciliation !== 'object' ||
        plan.preliminaryReconciliation === null ||
        !Array.isArray(plan.overdueSettlementTags)
      ) {
        throw new Error('Invalid overdue settlement plan');
      }
      return;
    default:
      throw new Error('Unknown persisted scheduled job plan type');
  }
}

export function parseScheduledJobPlan(planJson: string): ScheduledJobPlan {
  const plan = JSON.parse(planJson) as Partial<ScheduledJobPlan>;
  assertPlanShape(plan);
  return plan;
}

export async function discoverScheduledJobs(client: Database, tasks: ScheduledTask[]) {
  for (const task of tasks) {
    const inputJson = serializeScheduledJobInput(task);
    let job;
    try {
      job = await client.scheduledJobRun.create({
        data: {
          id: task.jobId,
          type: getScheduledJobType(task),
          entityKey: task.entityKey,
          scheduledAt: new Date(task.scheduledAt),
          inputJson,
        },
      });
    } catch (error) {
      // The deterministic primary key arbitrates concurrent discovery. A
      // matching readback means another dispatcher won safely.
      job = await client.scheduledJobRun.findUnique({ where: { id: task.jobId } });
      if (job === null) throw error;
    }
    if (
      job.inputJson !== inputJson ||
      job.type !== getScheduledJobType(task) ||
      job.entityKey !== task.entityKey ||
      job.scheduledAt.toISOString() !== task.scheduledAt
    ) {
      throw new Error(`Scheduled job identity collision for ${task.jobId}`);
    }
  }
}

export const MAX_SCHEDULED_JOB_FAILURES = 5;

const TERMINAL_SCHEDULED_JOB_STATUSES = [
  ScheduledJobStatus.COMPLETED,
  ScheduledJobStatus.FAILED,
] as const;

const ACTIVE_RECONCILIATION_STATUSES = [
  ScheduledJobStatus.RUNNING,
  ScheduledJobStatus.VERIFYING,
] as const;

function incompleteScheduledJobStatusFilter() {
  return { notIn: [...TERMINAL_SCHEDULED_JOB_STATUSES] };
}

const PIPELINE_SIMULATION_TYPES = [
  ScheduledJobType.REMITTANCE_SIMULATION,
  ScheduledJobType.SETTLEMENT_SIMULATION,
] as const;

const PIPELINE_RECONCILIATION_TYPES = [
  ScheduledJobType.RECONCILIATION,
  ScheduledJobType.REMITTANCE_OVERDUE_COLLECTION,
  ScheduledJobType.SETTLEMENT_OVERDUE_SETTLEMENT,
] as const;

function pipelineDispatchPriority(type: ScheduledJobType) {
  if (
    PIPELINE_RECONCILIATION_TYPES.includes(type as (typeof PIPELINE_RECONCILIATION_TYPES)[number])
  ) {
    return 2;
  }
  if (PIPELINE_SIMULATION_TYPES.includes(type as (typeof PIPELINE_SIMULATION_TYPES)[number])) {
    return 1;
  }
  return 0;
}

function compareRecoverableJobsForDispatch(
  left: Awaited<ReturnType<typeof loadRecoverableScheduledJobs>>[number],
  right: Awaited<ReturnType<typeof loadRecoverableScheduledJobs>>[number],
) {
  const scheduledDiff = left.scheduledAt.getTime() - right.scheduledAt.getTime();
  if (scheduledDiff !== 0) return scheduledDiff;
  if (left.entityKey === right.entityKey) {
    const priorityDiff = pipelineDispatchPriority(left.type) - pipelineDispatchPriority(right.type);
    if (priorityDiff !== 0) return priorityDiff;
  }
  const updatedDiff = left.updatedAt.getTime() - right.updatedAt.getTime();
  if (updatedDiff !== 0) return updatedDiff;
  return left.id.localeCompare(right.id);
}

export async function loadRecoverableScheduledJobs(client: Database, take = 100) {
  return await client.scheduledJobRun.findMany({
    where: { status: incompleteScheduledJobStatusFilter() },
    orderBy: [{ updatedAt: 'asc' }, { scheduledAt: 'asc' }],
    take: Math.min(take, 100),
    select: {
      id: true,
      status: true,
      failureCount: true,
      type: true,
      entityKey: true,
      scheduledAt: true,
      updatedAt: true,
    },
  });
}

export function filterRecoverableJobsForDispatch(
  jobs: Awaited<ReturnType<typeof loadRecoverableScheduledJobs>>,
) {
  const activeReconciliationByEntity = new Map<string, string>();
  for (const job of jobs) {
    if (
      job.type === ScheduledJobType.RECONCILIATION &&
      ACTIVE_RECONCILIATION_STATUSES.includes(
        job.status as (typeof ACTIVE_RECONCILIATION_STATUSES)[number],
      ) &&
      !activeReconciliationByEntity.has(job.entityKey)
    ) {
      activeReconciliationByEntity.set(job.entityKey, job.id);
    }
  }

  // Collection jobs of one minute share a reconciliation, so they run one after another: the
  // one already under way, or else the first by minute and ID. The rest stay recoverable, and
  // the scheduler comes back for them every minute.
  const [collection] = jobs
    .filter(({ type }) => type === ScheduledJobType.REMITTANCE_OVERDUE_COLLECTION)
    .sort(
      (left, right) =>
        Number(left.status === ScheduledJobStatus.DISCOVERED) -
          Number(right.status === ScheduledJobStatus.DISCOVERED) ||
        left.scheduledAt.getTime() - right.scheduledAt.getTime() ||
        left.id.localeCompare(right.id),
    );

  return jobs
    .filter((job) => {
      if (job.type === ScheduledJobType.REMITTANCE_OVERDUE_COLLECTION) {
        return job.id === collection.id;
      }
      if (job.type !== ScheduledJobType.RECONCILIATION) return true;
      const activeJobId = activeReconciliationByEntity.get(job.entityKey);
      return activeJobId === undefined || activeJobId === job.id;
    })
    .sort(compareRecoverableJobsForDispatch);
}

async function assertPipelineReadyForSettlementSimulation(
  client: Database,
  bankAccountId: number,
  scheduledAt: Date,
) {
  const settlementSimulation = await client.scheduledJobRun.findFirst({
    where: {
      type: ScheduledJobType.SETTLEMENT_SIMULATION,
      entityKey: String(bankAccountId),
      status: incompleteScheduledJobStatusFilter(),
      scheduledAt: { lte: scheduledAt },
    },
    select: { id: true },
    orderBy: { scheduledAt: 'asc' },
  });
  if (settlementSimulation !== null) {
    throw new Error(
      `Settlement simulation job ${settlementSimulation.id} must complete before reconciliation`,
    );
  }
}

async function assertPipelineReadyForRemittanceSimulation(
  client: Database,
  merchantId: number,
  scheduledAt: Date,
) {
  const remittanceSimulation = await client.scheduledJobRun.findFirst({
    where: {
      type: ScheduledJobType.REMITTANCE_SIMULATION,
      entityKey: String(merchantId),
      status: incompleteScheduledJobStatusFilter(),
      scheduledAt: { lte: scheduledAt },
    },
    select: { id: true },
    orderBy: { scheduledAt: 'asc' },
  });
  if (remittanceSimulation !== null) {
    throw new Error(
      `Remittance simulation job ${remittanceSimulation.id} must complete before reconciliation`,
    );
  }
}

async function assertPipelineReadyForTrusteeReconciliation(
  client: Database,
  bankAccountId: number,
  scheduledAt: Date,
) {
  await assertPipelineReadyForSettlementSimulation(client, bankAccountId, scheduledAt);

  const merchants = await client.merchant.findMany({
    where: {
      partnerships: {
        some: {
          service: {
            trusteeships: { some: { bankAccountId } },
          },
        },
      },
    },
    select: { id: true },
  });
  for (const { id } of merchants) {
    await assertPipelineReadyForRemittanceSimulation(client, id, scheduledAt);
  }
}

export async function loadScheduledJob(client: Database, jobId: string) {
  const job = await client.scheduledJobRun.findUnique({ where: { id: jobId } });
  if (job === null) throw new Error(`Scheduled job ${jobId} does not exist`);
  const input = parseScheduledJobInput(job.inputJson);
  if (input.jobId !== job.id) throw new Error(`Scheduled job ${jobId} input mismatch`);
  return { job, input };
}

export function reconciliationPlanFromJob(plan: ScheduledJobPlan) {
  if (plan.type === 'reconcile-trustee') return plan.reconciliation;
  if (plan.type === 'collect-overdue-remittances' || plan.type === 'settle-overdue-settlements') {
    return plan.preliminaryReconciliation;
  }
  throw new Error('Not a reconciliation pipeline plan');
}

/**
 * Shops that pay into the same account are collected from in the same minute, and an account
 * is reconciled once a minute at most. The first job reconciles; the others use its result.
 */
async function preparePreliminaryReconciliation(
  client: Database,
  bankAccountId: number,
  scheduledAt: Date,
) {
  const completed = await client.reconciliationRun.findFirst({
    where: {
      status: ReconciliationRunStatus.COMPLETED,
      reconciliation: { bankAccountId, createdAt: scheduledAt },
    },
    select: { planJson: true },
  });
  if (completed !== null) {
    const plan = parseScheduledJobPlan(completed.planJson);
    return {
      preliminaryReconciliation: reconciliationPlanFromJob(plan),
      sharesReconciliation: true,
    };
  }
  return {
    preliminaryReconciliation: await prepareReconciliation(client, bankAccountId, scheduledAt),
  };
}

async function preparePlan(
  client: Database,
  input: ScheduledJobInputV1,
): Promise<ScheduledJobPlan> {
  const scheduledAt = new Date(input.scheduledAt);
  switch (input.type) {
    case 'rotate-acknowledgement': {
      const [acknowledgements, remittances] = await Promise.all([
        client.acknowledgement.findMany({
          where: { partnershipId: input.partnershipId, status: AcknowledgementStatus.OPEN },
          orderBy: [{ createdAt: 'desc' }, { tag: 'asc' }],
          select: { tag: true },
        }),
        client.remittance.findMany({
          where: {
            merchant: { partnerships: { some: { id: input.partnershipId } } },
            status: RemittanceStatus.OPEN,
          },
          orderBy: [{ createdAt: 'desc' }, { tag: 'asc' }],
          select: { tag: true },
        }),
      ]);
      return {
        version: 1,
        type: input.type,
        priorAcknowledgementTags: acknowledgements.map(({ tag }) => tag),
        priorRemittanceTags: remittances.map(({ tag }) => tag),
      };
    }
    case 'issue-merchant-remittance':
      return {
        version: 1,
        type: input.type,
        ...(await prepareMerchantRemittanceIssuance(client, {
          merchantId: input.merchantId,
          timestamp: scheduledAt,
          scheduledJobId: input.jobId,
        })),
      };
    case 'simulate-merchant-remittance': {
      const bankAccountId = await resolveMerchantTrusteeAccount(client, input.merchantId);
      const items = await client.remittance.findMany({
        where: {
          merchantId: input.merchantId,
          amount: { gt: 0 },
          status: {
            in: [RemittanceStatus.ISSUED, RemittanceStatus.DELAYED, RemittanceStatus.INCOMPLETE],
          },
        },
        orderBy: { tag: 'asc' },
        select: { tag: true, amount: true },
      });
      return {
        version: 1,
        type: input.type,
        items: items.map(({ tag, amount }) => ({
          simulationKey: tag,
          sourceTag: tag,
          amount,
          bankAccountId,
        })),
      };
    }
    case 'reconcile-trustee': {
      const activeJob = await client.scheduledJobRun.findFirst({
        where: {
          id: { not: input.jobId },
          type: ScheduledJobType.RECONCILIATION,
          entityKey: String(input.bankAccountId),
          status: { in: [...ACTIVE_RECONCILIATION_STATUSES] },
        },
        select: { id: true },
      });
      if (activeJob !== null) {
        throw new Error(`Active reconciliation job ${activeJob.id} must complete first`);
      }
      const olderJob = await client.scheduledJobRun.findFirst({
        where: {
          id: { not: input.jobId },
          type: ScheduledJobType.RECONCILIATION,
          entityKey: String(input.bankAccountId),
          status: incompleteScheduledJobStatusFilter(),
          scheduledAt: { lt: scheduledAt },
        },
        select: { id: true },
        orderBy: { scheduledAt: 'asc' },
      });
      if (olderJob !== null) {
        throw new Error(`Older reconciliation job ${olderJob.id} must complete first`);
      }
      await assertBankAccountReconciliationAvailable(client, input.bankAccountId, input.jobId);
      await assertPipelineReadyForTrusteeReconciliation(client, input.bankAccountId, scheduledAt);
      return {
        version: 1,
        type: input.type,
        reconciliation: await prepareReconciliation(client, input.bankAccountId, scheduledAt),
      };
    }
    case 'collect-overdue-remittances': {
      const bankAccountId = await resolveMerchantTrusteeAccount(client, input.merchantId);
      await assertBankAccountReconciliationAvailable(client, bankAccountId, input.jobId);
      await assertPipelineReadyForRemittanceSimulation(client, input.merchantId, scheduledAt);
      const reconciliation = await preparePreliminaryReconciliation(
        client,
        bankAccountId,
        scheduledAt,
      );
      return {
        version: 1,
        type: input.type,
        bankAccountId,
        ...reconciliation,
        overdueRemittanceTags: withoutPaidAdvices(
          await prepareOverdueRemittanceTags(client, input.merchantId, scheduledAt),
          reconciliation.preliminaryReconciliation.credits.advices,
        ),
      };
    }
    case 'settle-overdue-settlements': {
      await assertBankAccountReconciliationAvailable(client, input.bankAccountId, input.jobId);
      await assertPipelineReadyForSettlementSimulation(client, input.bankAccountId, scheduledAt);
      const reconciliation = await preparePreliminaryReconciliation(
        client,
        input.bankAccountId,
        scheduledAt,
      );
      return {
        version: 1,
        type: input.type,
        ...reconciliation,
        overdueSettlementTags: withoutPaidAdvices(
          await prepareOverdueSettlementTags(client, input.bankAccountId, scheduledAt),
          reconciliation.preliminaryReconciliation.debits.advices,
        ),
      };
    }
    case 'issue-trustee-settlements': {
      const olderJob = await client.scheduledJobRun.findFirst({
        where: {
          id: { not: input.jobId },
          type: ScheduledJobType.SETTLEMENT_ISSUANCE,
          entityKey: String(input.bankAccountId),
          status: incompleteScheduledJobStatusFilter(),
          scheduledAt: { lt: scheduledAt },
        },
        select: { id: true },
        orderBy: { scheduledAt: 'asc' },
      });
      if (olderJob !== null) {
        throw new Error(`Older settlement issuance job ${olderJob.id} must complete first`);
      }
      return {
        version: 1,
        type: input.type,
        ...(await prepareCharitySettlementIssuance(
          client,
          input.bankAccountId,
          scheduledAt,
          input.jobId,
        )),
      };
    }
    case 'simulate-trustee-settlement': {
      const items = await client.settlement.findMany({
        where: {
          trusteeAccountId: input.bankAccountId,
          status: { in: ['SCHEDULED', 'PARTIAL', 'PENDING', 'INCOMPLETE'] },
        },
        orderBy: { tag: 'asc' },
        select: { tag: true, amount: true },
      });
      return {
        version: 1,
        type: input.type,
        items: items.map(({ tag, amount }) => ({
          simulationKey: tag,
          sourceTag: tag,
          amount,
          bankAccountId: input.bankAccountId,
        })),
      };
    }
  }
}

export async function prepareScheduledJob(client: Database, jobId: string) {
  const { job, input } = await loadScheduledJob(client, jobId);
  const plan =
    job.planJson === null ? await preparePlan(client, input) : parseScheduledJobPlan(job.planJson);
  if (plan.type !== input.type) throw new Error(`Scheduled job ${jobId} plan type mismatch`);
  const planJson = stableJson(plan);

  if (job.planJson === null) {
    await client.scheduledJobRun.updateMany({
      where: { id: jobId, planJson: null, status: ScheduledJobStatus.DISCOVERED },
      data: { planJson, status: ScheduledJobStatus.PREPARED },
    });
  }
  const persisted = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (persisted.planJson !== planJson) throw new Error(`Scheduled job ${jobId} plan changed`);
  if (persisted.status === ScheduledJobStatus.DISCOVERED) {
    await client.scheduledJobRun.updateMany({
      where: { id: jobId, status: ScheduledJobStatus.DISCOVERED },
      data: { status: ScheduledJobStatus.PREPARED },
    });
  }
  return plan;
}

async function setResultKey(client: Database, jobId: string, resultKey: string) {
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, resultKey: null },
    data: { resultKey },
  });
  const job = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (job.resultKey !== resultKey) throw new Error(`Scheduled job ${jobId} result key changed`);
}

async function completeRemittancePlan(
  client: Database,
  plan: RemittanceIssuancePlan,
  { merchantId, scheduledAt, jobId }: { merchantId: number; scheduledAt: string; jobId: string },
): Promise<RemittanceIssuancePlanData> {
  const { supersedingRemittance, issuedAt, sourceRemittanceTags } = plan;
  if (supersedingRemittance === undefined || issuedAt === undefined) {
    return await prepareMerchantRemittanceIssuance(client, {
      merchantId,
      timestamp: new Date(scheduledAt),
      scheduledJobId: jobId,
      sourceRemittanceTags,
    });
  }
  if (plan.merchantId !== merchantId || plan.scheduledJobId !== jobId || issuedAt !== scheduledAt) {
    throw new Error(`Remittance issuance plan of ${jobId} belongs to another job`);
  }
  return {
    merchantId,
    scheduledJobId: jobId,
    issuedAt,
    sourceRemittanceTags,
    supersedingRemittance,
  };
}

/**
 * Issues what the merchant owes and stores the result in one transaction. The job's row is
 * locked meanwhile, so a second attempt waits and then finds the result of the first.
 */
async function issueRemittanceOnce(
  client: PrismaClient,
  jobId: string,
  plan: RemittanceIssuancePlanData,
) {
  await inTransaction(client, async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "ScheduledJobRun" WHERE "id" = ${jobId} FOR UPDATE`;
    const { resultKey } = await tx.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
    if (resultKey !== null) return;
    const remittance = await issueMerchantRemittance(tx, plan);
    await setResultKey(tx, jobId, remittance?.tag ?? 'zero-work');
  });
}

export async function executeNonReconciliationJob(client: PrismaClient, jobId: string) {
  const { job, input } = await loadScheduledJob(client, jobId);
  if (job.planJson === null) throw new Error(`Scheduled job ${jobId} is not prepared`);
  const plan = parseScheduledJobPlan(job.planJson);
  if (plan.type === 'reconcile-trustee') throw new Error('Reconciliation uses phased execution');
  if (plan.type === 'collect-overdue-remittances') {
    throw new Error('Overdue remittance collection uses phased execution');
  }
  if (plan.type === 'settle-overdue-settlements') {
    throw new Error('Overdue settlement uses phased execution');
  }

  await client.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.PREPARED },
    data: { status: ScheduledJobStatus.RUNNING, startedAt: new Date(input.scheduledAt) },
  });

  switch (plan.type) {
    case 'rotate-acknowledgement': {
      if (input.type !== plan.type) throw new Error('Acknowledgement input mismatch');
      // Fill the closing periods first, so that closing them counts the generated donations.
      for (const tag of plan.priorAcknowledgementTags) {
        await fillAcknowledgement({
          client,
          tag,
          trigger: 'rotation',
          now: new Date(input.scheduledAt),
        });
      }
      const acknowledgement = await ensureOpenAcknowledgement(client, {
        partnershipId: input.partnershipId,
        scheduled: true,
        timestamp: new Date(input.scheduledAt),
        scheduledJobId: jobId,
      });
      await setResultKey(client, jobId, acknowledgement.tag);
      break;
    }
    case 'issue-merchant-remittance': {
      if (input.type !== plan.type) throw new Error('Remittance input mismatch');
      if (job.resultKey !== null) break; // An earlier attempt has issued it.
      // Issuing ends the current periods early, so they get their last donations now.
      const openAcknowledgements = await client.acknowledgement.findMany({
        where: {
          partnership: { merchantId: input.merchantId },
          status: AcknowledgementStatus.OPEN,
        },
        select: { tag: true },
      });
      for (const { tag } of openAcknowledgements) {
        await fillAcknowledgement({
          client,
          tag,
          trigger: 'remittance',
          now: new Date(input.scheduledAt),
        });
      }
      // Outside the transaction, so that new donations see at once which period is open.
      await ensureOpenRemittance(client, {
        merchantId: input.merchantId,
        scheduled: true,
        timestamp: new Date(input.scheduledAt),
      });
      await issueRemittanceOnce(client, jobId, await completeRemittancePlan(client, plan, input));
      break;
    }
    case 'simulate-merchant-remittance':
      await recordMerchantInboundRemittances(client, plan.items);
      await setResultKey(client, jobId, `credits:${plan.items.length}`);
      break;
    case 'issue-trustee-settlements':
      await issueCharitySettlements(client, plan);
      await setResultKey(client, jobId, plan.paymentSchedule?.tag ?? 'zero-work');
      break;
    case 'simulate-trustee-settlement':
      await recordTrusteeOutboundSettlements(client, plan.items);
      await setResultKey(client, jobId, `debits:${plan.items.length}`);
      break;
  }
  await verifyScheduledJobResult(client, jobId);
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.RUNNING },
    data: { status: ScheduledJobStatus.VERIFYING },
  });
}

function assertExactCount(actual: number, expected: number, subject: string) {
  if (actual !== expected) throw new Error(`${subject}: expected ${expected}, found ${actual}`);
}

function logJobVerification(
  job: { id: string; type: string; status: string; failureCount: number },
  expectedCounts: Record<string, number>,
  actualCounts: Record<string, number>,
) {
  console.dir({
    message: 'scheduled job result verified',
    jobId: job.id,
    type: job.type,
    phase: job.status,
    failureCount: job.failureCount,
    expectedCounts,
    actualCounts,
    verificationErrors: [],
  });
}

export async function verifyScheduledJobResult(client: Database, jobId: string) {
  const { job, input } = await loadScheduledJob(client, jobId);
  if (job.planJson === null) throw new Error(`Scheduled job ${jobId} has no persisted plan`);
  const plan = parseScheduledJobPlan(job.planJson);
  switch (plan.type) {
    case 'rotate-acknowledgement': {
      if (input.type !== plan.type || job.resultKey === null)
        throw new Error('Missing acknowledgement result');
      const result = await client.acknowledgement.findUnique({
        where: { tag: job.resultKey },
        include: { remittance: true },
      });
      if (
        result === null ||
        result.partnershipId !== input.partnershipId ||
        result.status !== AcknowledgementStatus.OPEN ||
        result.remittance === null ||
        result.remittance.status !== RemittanceStatus.OPEN
      ) {
        throw new Error(`Acknowledgement rotation ${jobId} is incomplete`);
      }
      if (!plan.priorAcknowledgementTags.includes(result.tag) && result.scheduledJobId !== jobId) {
        throw new Error(`Acknowledgement ${result.tag} is missing its scheduled job marker`);
      }
      if (
        !plan.priorRemittanceTags.includes(result.remittance.tag) &&
        result.remittance.scheduledJobId !== jobId
      ) {
        throw new Error(`Remittance ${result.remittance.tag} is missing its scheduled job marker`);
      }
      const unclosedPrior = await client.acknowledgement.count({
        where: {
          tag: { in: plan.priorAcknowledgementTags.filter((tag) => tag !== result.tag) },
          status: AcknowledgementStatus.OPEN,
        },
      });
      assertExactCount(unclosedPrior, 0, 'open prior acknowledgements');
      logJobVerification(
        job,
        { resultAcknowledgements: 1, resultRemittances: 1, openPriorAcknowledgements: 0 },
        {
          resultAcknowledgements: 1,
          resultRemittances: 1,
          openPriorAcknowledgements: unclosedPrior,
        },
      );
      return;
    }
    case 'issue-merchant-remittance': {
      if (input.type !== plan.type || job.resultKey === null) {
        throw new Error('Missing remittance issuance result');
      }
      const issued = job.resultKey === 'zero-work' ? 0 : 1;
      await verifyMerchantRemittanceIssuance(
        client,
        await completeRemittancePlan(client, plan, input),
        issued === 0 ? null : job.resultKey,
      );
      const counts = { sources: plan.sourceRemittanceTags.length, issuedRemittances: issued };
      logJobVerification(job, counts, counts);
      return;
    }
    case 'simulate-merchant-remittance': {
      let actual = 0;
      for (const item of plan.items) {
        const credits = await client.credit.findMany({
          where: { simulationKey: item.simulationKey },
        });
        assertExactCount(credits.length, 1, `credit ${item.simulationKey}`);
        actual += credits.length;
        const credit = credits[0];
        if (
          credit.amount !== item.amount ||
          credit.bankAccountId !== item.bankAccountId ||
          credit.detailOne !== item.sourceTag
        ) {
          throw new Error(`Credit ${item.simulationKey} does not match its plan`);
        }
      }
      logJobVerification(job, { credits: plan.items.length }, { credits: actual });
      return;
    }
    case 'simulate-trustee-settlement': {
      let actual = 0;
      for (const item of plan.items) {
        const debits = await client.debit.findMany({
          where: { simulationKey: item.simulationKey },
        });
        assertExactCount(debits.length, 1, `debit ${item.simulationKey}`);
        actual += debits.length;
        const debit = debits[0];
        if (
          debit.amount !== item.amount ||
          debit.bankAccountId !== item.bankAccountId ||
          debit.detailOne !== item.sourceTag
        ) {
          throw new Error(`Debit ${item.simulationKey} does not match its plan`);
        }
      }
      logJobVerification(job, { debits: plan.items.length }, { debits: actual });
      return;
    }
    case 'issue-trustee-settlements': {
      if (input.type !== plan.type) throw new Error('Settlement issuance input mismatch');
      const expectedResult = plan.paymentSchedule?.tag ?? 'zero-work';
      if (job.resultKey !== expectedResult) {
        throw new Error(`Settlement issuance ${jobId} has an incorrect result key`);
      }
      await verifyCharitySettlementIssuance(client, plan);
      logJobVerification(
        job,
        { paymentSchedules: plan.paymentSchedule === null ? 0 : 1, advices: plan.advices.length },
        { paymentSchedules: plan.paymentSchedule === null ? 0 : 1, advices: plan.advices.length },
      );
      return;
    }
    case 'reconcile-trustee':
    case 'collect-overdue-remittances':
    case 'settle-overdue-settlements':
      throw new Error('Use pipeline final verification');
  }
}

export async function completeScheduledJob(client: Database, jobId: string) {
  await verifyScheduledJobResult(client, jobId);
  const verifiedAt = new Date();
  await client.scheduledJobRun.updateMany({
    where: { id: jobId, status: ScheduledJobStatus.VERIFYING },
    data: {
      status: ScheduledJobStatus.COMPLETED,
      verifiedAt,
      completedAt: verifiedAt,
      lastError: null,
    },
  });
  const completed = await client.scheduledJobRun.findUniqueOrThrow({ where: { id: jobId } });
  if (completed.status !== ScheduledJobStatus.COMPLETED) {
    throw new Error(`Scheduled job ${jobId} did not persist completion`);
  }
  await verifyScheduledJobResult(client, jobId);
  return completed;
}

export async function recordScheduledJobFailure(client: Database, jobId: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const result = await client.scheduledJobRun.update({
    where: { id: jobId },
    data: { failureCount: { increment: 1 }, lastError: message.slice(0, 4_000) },
    select: { type: true, status: true, failureCount: true },
  });
  if (
    result.failureCount >= MAX_SCHEDULED_JOB_FAILURES &&
    result.status !== ScheduledJobStatus.COMPLETED &&
    result.status !== ScheduledJobStatus.FAILED
  ) {
    await client.scheduledJobRun.updateMany({
      where: {
        id: jobId,
        status: { notIn: [...TERMINAL_SCHEDULED_JOB_STATUSES] },
      },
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
      terminalFailure: result.failureCount >= MAX_SCHEDULED_JOB_FAILURES,
      verificationError: message,
      expectedCounts: null,
      actualCounts: null,
    }),
  );
}
