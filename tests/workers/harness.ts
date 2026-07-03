import { createPrismaClient } from '@/libraries/prisma';
import {
  completeReconciliationJob,
  recordReconciledCredits,
  recordReconciledDebits,
  recordReconciliation,
  updateReconciledAdvices,
} from '@/services/banking/reconciliation';
import {
  completeScheduledJob,
  discoverScheduledJobs,
  executeNonReconciliationJob,
  filterRecoverableJobsForDispatch,
  loadRecoverableScheduledJobs,
  loadScheduledJob,
  parseScheduledJobPlan,
  prepareScheduledJob,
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
  | { action: 'reconciliationRead'; tag: string }
  | { action: 'resolveMerchantAccount'; merchantId: number }
  | { action: 'selectDue'; scheduledAt: string }
  | { action: 'selectNext'; from: string }
  | {
      action: 'reconciliation';
      jobId: string;
      phase: 'header' | 'credits' | 'debits' | 'advices' | 'complete';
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
    case 'reconciliationRead':
      return await withPrisma(
        env,
        async (client) => await readReconciliationReportWithClient(client, input.tag),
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
          const plan = persisted.reconciliation;
          switch (input.phase) {
            case 'header':
              await recordReconciliation(client, plan, input.jobId, job.planJson);
              break;
            case 'credits':
              await recordReconciledCredits(client, plan, input.jobId);
              break;
            case 'debits':
              await recordReconciledDebits(client, plan, input.jobId);
              break;
            case 'advices':
              await updateReconciledAdvices(client, plan, input.jobId);
              break;
            case 'complete':
              await completeReconciliationJob(client, plan, input.jobId);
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
