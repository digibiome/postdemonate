import { createPrismaClient } from '@/libraries/prisma';
import {
  completeOverduePipelineJob,
  markOverdueRemittances,
  markOverdueSettlements,
  recordOverdueRun,
} from '@/services/banking/overdue';
import {
  executeReconciliationPhase,
  finalizePreliminaryReconciliation,
} from '@/services/banking/reconciliation/run';
import {
  completeScheduledJob,
  discoverScheduledJobs,
  executeNonReconciliationJob,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
  loadScheduledJob,
  parseScheduledJobPlan,
  prepareScheduledJob,
  recordScheduledJobFailure,
} from '@/system/scheduling/jobs';
import { getDonationScheduler } from '@/system/scheduling/scheduler';
import { createScheduledTask, type ScheduledTaskInput } from '@/system/scheduling/types';
import { resolveDemoDonationTargetWithClient } from '@/services/demo';
import { resolveMerchantTrusteeAccount } from '@/domain/verification/banking';
import { selectDueScheduledTasks, selectNextScheduledAt } from '@/system/scheduling';
import { createDonationWithClient } from '@/services/collection/donation';
import {
  createTrackingWithClient,
  deleteTrackingWithClient,
  updateTrackingStatusWithClient,
} from '@/repositories/tracking';
import type { Currency, TrackingStatus } from '@/database/resources/enums';
import { followDonationWithClient, unfollowDonationWithClient } from '@/services/tracking/follow';
import { readTrackingDonationWithClient } from '@/services/tracking/donation';
import { getFollowingDonationsWithClient } from '@/services/tracking';
import { readReconciliationReportWithClient } from '@/services/reporting/tracking';
import {
  countLedgerEntriesWithClient,
  getLedgerPageWithClient,
  getTrusteeAccountWithClient,
} from '@/services/ledger';
import { ensureTrackerProfileWithClient } from '@/services/account/tracker-profile';
import {
  getDelayedRemittanceNotifiables,
  getPendingSettlementNotifiables,
  getRemittanceNotifiables,
  getSettlementNotifiables,
} from '@/repositories/notifiables';
import { setActivationPhoneNumberWithClient } from '@/services/account/activation';

type HarnessRequest =
  | { action: 'migrate'; migrations: Array<{ name: string; queries: string[] }> }
  | { action: 'sql'; query: string; params?: unknown[]; mode?: 'all' | 'run' }
  | {
      action: 'discover';
      input: ScheduledTaskInput;
      scheduledAt: string;
      key: string;
      repeat?: number;
      concurrent?: boolean;
    }
  | { action: 'prepare'; jobId: string }
  | { action: 'recordFailure'; jobId: string; repeat?: number; message?: string }
  | { action: 'execute'; jobId: string; repeat?: number; concurrent?: boolean }
  | { action: 'complete'; jobId: string; repeat?: number }
  | { action: 'workflowCreate'; jobId: string }
  | { action: 'workflowStatus'; jobId: string }
  | { action: 'schedulerEnsure'; referenceTime: number }
  | { action: 'schedulerReschedule'; referenceTime: number }
  | { action: 'schedulerInspect' }
  | { action: 'recoverableForDispatch' }
  | { action: 'resolveDemo'; key: string }
  | {
      action: 'createDonation';
      data: {
        partnershipId: number;
        pointId: number;
        currency?: Currency;
        amount: number;
        timezone?: string;
        timestamp?: string;
      };
    }
  | {
      action: 'trackingCreate';
      userId: string;
      donationTag: string;
      status: TrackingStatus;
      timezone: string;
    }
  | { action: 'trackingUpdate'; ids: number[]; status: TrackingStatus }
  | { action: 'trackingDelete'; userId: string; donationTag: string }
  | { action: 'trackingFollow'; userId: string; donationTag: string; timezone: string }
  | { action: 'trackingUnfollow'; userId: string; donationTag: string }
  | { action: 'trackingRead'; userId: string; donationTag: string }
  | { action: 'trackingList'; userId: string }
  | { action: 'trackerProfileEnsure'; userId: string }
  | { action: 'notifiableCounts' }
  | {
      action: 'activationStagePhone';
      userId: string;
      callingCode: string;
      phone: string;
    }
  | { action: 'reconciliationRead'; tag: string }
  | { action: 'ledgerAccount' }
  | { action: 'ledgerCount'; bankAccountId: number }
  | { action: 'ledgerPage'; bankAccountId: number; page: number; pageSize?: number }
  | { action: 'resolveMerchantAccount'; merchantId: number }
  | { action: 'selectDue'; scheduledAt: string }
  | { action: 'selectNext'; from: string }
  | {
      action: 'reconciliation';
      jobId: string;
      phase: 'header' | 'credits' | 'debits' | 'advices' | 'complete';
      repeat?: number;
    }
  | {
      action: 'pipeline';
      jobId: string;
      phase:
        | 'header'
        | 'credits'
        | 'debits'
        | 'advices'
        | 'complete'
        | 'preliminary-finalize'
        | 'mark-overdue'
        | 'complete-pipeline';
      repeat?: number;
    };

async function withPrisma<T>(
  env: CloudflareEnv,
  operation: (client: ReturnType<typeof createPrismaClient>) => Promise<T>,
) {
  const client = createPrismaClient(env.DB, { acknowledgeNonAtomicWrites: true });
  try {
    return await operation(client);
  } finally {
    await client.$disconnect();
  }
}

async function runRequest(env: CloudflareEnv, input: HarnessRequest) {
  switch (input.action) {
    case 'migrate':
      for (const migration of input.migrations) {
        await env.DB.batch(migration.queries.map((query) => env.DB.prepare(query)));
      }
      return { migrations: input.migrations.length };
    case 'sql': {
      const statement = env.DB.prepare(input.query).bind(...(input.params ?? []));
      return input.mode === 'run' ? await statement.run() : await statement.all();
    }
    case 'discover': {
      const task = createScheduledTask(input.input, new Date(input.scheduledAt), input.key);
      await withPrisma(env, async (client) => {
        const operations = Array.from(
          { length: input.repeat ?? 1 },
          () => () => discoverScheduledJobs(client, [task]),
        );
        if (input.concurrent) {
          await Promise.all(operations.map((operation) => operation()));
        } else {
          for (const operation of operations) await operation();
        }
      });
      return task;
    }
    case 'prepare':
      return await withPrisma(
        env,
        async (client) => await prepareScheduledJob(client, input.jobId),
      );
    case 'recordFailure':
      return await withPrisma(env, async (client) => {
        for (let attempt = 0; attempt < (input.repeat ?? 1); attempt += 1) {
          await recordScheduledJobFailure(
            client,
            input.jobId,
            input.message ?? `test failure ${attempt + 1}`,
          );
        }
        return await client.scheduledJobRun.findUniqueOrThrow({
          where: { id: input.jobId },
          select: { status: true, failureCount: true, lastError: true },
        });
      });
    case 'execute':
      return await withPrisma(env, async (client) => {
        const operations = Array.from(
          { length: input.repeat ?? 1 },
          () => () => executeNonReconciliationJob(client, input.jobId),
        );
        if (input.concurrent) {
          const attempts = await Promise.allSettled(operations.map((operation) => operation()));
          if (
            attempts.some(({ status }) => status === 'rejected') &&
            attempts.every(({ status }) => status === 'rejected')
          ) {
            throw (attempts[0] as PromiseRejectedResult).reason;
          }
        } else {
          for (const operation of operations) await operation();
        }
        return { jobId: input.jobId };
      });
    case 'complete':
      return await withPrisma(env, async (client) => {
        for (let attempt = 0; attempt < (input.repeat ?? 1); attempt += 1) {
          await completeScheduledJob(client, input.jobId);
        }
        return { jobId: input.jobId };
      });
    case 'workflowCreate': {
      const instance = await env.DONATION_JOB_WORKFLOW.create({
        id: input.jobId,
        params: { jobId: input.jobId },
      });
      return { id: instance.id };
    }
    case 'workflowStatus': {
      const instance = await env.DONATION_JOB_WORKFLOW.get(input.jobId);
      return await instance.status();
    }
    case 'schedulerEnsure':
      return await getDonationScheduler(env).ensureAlarm(input.referenceTime);
    case 'schedulerReschedule':
      return await getDonationScheduler(env).reschedule(input.referenceTime);
    case 'schedulerInspect':
      return await getDonationScheduler(env).inspectAlarm();
    case 'recoverableForDispatch':
      return await withPrisma(env, async (client) => {
        const jobs = await loadRecoverableScheduledJobs(client, 100);
        return filterRecoverableJobsForDispatch(jobs).map(({ id, type, entityKey, status }) => ({
          id,
          type,
          entityKey,
          status,
        }));
      });
    case 'resolveDemo':
      return await withPrisma(
        env,
        async (client) => await resolveDemoDonationTargetWithClient(client, input.key),
      );
    case 'createDonation':
      return await withPrisma(
        env,
        async (client) =>
          await createDonationWithClient(client, {
            ...input.data,
            timestamp:
              input.data.timestamp === undefined ? undefined : new Date(input.data.timestamp),
          }),
      );
    case 'trackingCreate':
      return await withPrisma(
        env,
        async (client) =>
          await createTrackingWithClient(client, {
            userId: input.userId,
            donationTag: input.donationTag,
            status: input.status,
            timezone: input.timezone,
          }),
      );
    case 'trackingUpdate':
      return await withPrisma(
        env,
        async (client) => await updateTrackingStatusWithClient(client, input.ids, input.status),
      );
    case 'trackingDelete':
      return await withPrisma(
        env,
        async (client) =>
          await deleteTrackingWithClient(client, {
            userId: input.userId,
            donationTag: input.donationTag,
          }),
      );
    case 'trackingFollow':
      return await withPrisma(
        env,
        async (client) =>
          await followDonationWithClient(client, {
            userId: input.userId,
            donationTag: input.donationTag,
            timezone: input.timezone,
            notify: false,
          }),
      );
    case 'trackingUnfollow':
      return await withPrisma(
        env,
        async (client) =>
          await unfollowDonationWithClient(client, {
            userId: input.userId,
            donationTag: input.donationTag,
          }),
      );
    case 'trackingRead':
      return await withPrisma(
        env,
        async (client) =>
          await readTrackingDonationWithClient(client, input.donationTag, input.userId),
      );
    case 'trackingList':
      return await withPrisma(
        env,
        async (client) => await getFollowingDonationsWithClient(client, input.userId),
      );
    case 'trackerProfileEnsure':
      return await withPrisma(
        env,
        async (client) => await ensureTrackerProfileWithClient(client, input.userId),
      );
    case 'notifiableCounts':
      return await withPrisma(env, async (client) => ({
        remittance: (await getRemittanceNotifiables(client)).length,
        delayed: (await getDelayedRemittanceNotifiables(client)).length,
        settlement: (await getSettlementNotifiables(client)).length,
        pending: (await getPendingSettlementNotifiables(client)).length,
      }));
    case 'activationStagePhone':
      return await withPrisma(
        env,
        async (client) =>
          await setActivationPhoneNumberWithClient(client, {
            userId: input.userId,
            callingCode: input.callingCode,
            phone: input.phone,
          }),
      );
    case 'reconciliationRead':
      return await withPrisma(
        env,
        async (client) => await readReconciliationReportWithClient(client, input.tag),
      );
    case 'ledgerAccount':
      return await withPrisma(
        env,
        async (client) => await getTrusteeAccountWithClient(client),
      );
    case 'ledgerCount':
      return await withPrisma(
        env,
        async (client) => await countLedgerEntriesWithClient(client, input.bankAccountId),
      );
    case 'ledgerPage':
      return await withPrisma(
        env,
        async (client) =>
          await getLedgerPageWithClient(client, input.bankAccountId, input.page, input.pageSize),
      );
    case 'resolveMerchantAccount':
      return await withPrisma(
        env,
        async (client) => await resolveMerchantTrusteeAccount(client, input.merchantId),
      );
    case 'selectDue':
      return await withPrisma(
        env,
        async (client) => await selectDueScheduledTasks(client, new Date(input.scheduledAt)),
      );
    case 'selectNext':
      return await withPrisma(
        env,
        async (client) => await selectNextScheduledAt(client, new Date(input.from)),
      );
    case 'reconciliation':
      return await withPrisma(env, async (client) => {
        for (let attempt = 0; attempt < (input.repeat ?? 1); attempt += 1) {
          const { job } = await loadScheduledJob(client, input.jobId);
          if (job.planJson === null) throw new Error('Missing reconciliation plan');
          const persisted = parseScheduledJobPlan(job.planJson);
          if (persisted.type !== 'reconcile-trustee') throw new Error('Not a reconciliation job');
          await executeReconciliationPhase(
            client,
            persisted.reconciliation,
            input.phase,
            input.jobId,
            input.phase === 'header' ? job.planJson : undefined,
          );
        }
        return { jobId: input.jobId, phase: input.phase };
      });
    case 'pipeline':
      return await withPrisma(env, async (client) => {
        for (let attempt = 0; attempt < (input.repeat ?? 1); attempt += 1) {
          const { job } = await loadScheduledJob(client, input.jobId);
          if (job.planJson === null) throw new Error('Missing pipeline plan');
          const persisted = parseScheduledJobPlan(job.planJson);
          if (
            persisted.type !== 'reconcile-trustee' &&
            persisted.type !== 'collect-overdue-remittances' &&
            persisted.type !== 'settle-overdue-settlements'
          ) {
            throw new Error('Not a pipeline job');
          }
          const reconciliationPlan =
            persisted.type === 'reconcile-trustee'
              ? persisted.reconciliation
              : persisted.preliminaryReconciliation;
          switch (input.phase) {
            case 'header':
            case 'credits':
            case 'debits':
            case 'advices':
            case 'complete':
              await executeReconciliationPhase(
                client,
                reconciliationPlan,
                input.phase,
                input.jobId,
                input.phase === 'header' ? job.planJson : undefined,
              );
              break;
            case 'preliminary-finalize':
              if (persisted.type === 'reconcile-trustee') {
                throw new Error('Standalone reconciliation has no preliminary finalize phase');
              }
              await finalizePreliminaryReconciliation(client, reconciliationPlan, input.jobId);
              await recordOverdueRun(
                client,
                input.jobId,
                job.planJson,
                reconciliationPlan.reconciliation.tag,
                persisted.type === 'collect-overdue-remittances'
                  ? persisted.overdueRemittanceTags.length
                  : persisted.overdueSettlementTags.length,
              );
              break;
            case 'mark-overdue':
              if (persisted.type === 'collect-overdue-remittances') {
                await markOverdueRemittances(client, persisted, input.jobId);
              } else if (persisted.type === 'settle-overdue-settlements') {
                await markOverdueSettlements(client, persisted, input.jobId);
              } else {
                throw new Error('Standalone reconciliation has no overdue phase');
              }
              break;
            case 'complete-pipeline':
              if (persisted.type === 'reconcile-trustee') {
                throw new Error('Use reconciliation complete for standalone reconciliation');
              }
              await completeOverduePipelineJob(client, persisted, input.jobId);
              break;
          }
        }
        return { jobId: input.jobId, phase: input.phase };
      });
  }
}

export { DonationScheduler } from '@/system/scheduling/scheduler';
export { DonationJobWorkflow } from '@/system/scheduling/workflow';

export default {
  async fetch(request: Request, env: CloudflareEnv) {
    try {
      const result = await runRequest(env, (await request.json()) as HarnessRequest);
      return Response.json({ ok: true, result });
    } catch (error) {
      return Response.json(
        {
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 },
      );
    }
  },
} satisfies ExportedHandler<CloudflareEnv>;
