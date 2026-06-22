import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
// @ts-ignore -- OpenNext generates this module before Wrangler bundles the Worker.
import handler from './.open-next/worker.js';
import { ScheduledJobStatus } from '@/database/resources/enums';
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
  executeNonReconciliationJob,
  loadScheduledJob,
  parseScheduledJobPlan,
  prepareScheduledJob,
  recordScheduledJobFailure,
} from '@/system/scheduling/jobs';
import { getDonationScheduler } from '@/system/scheduling/scheduler';

type ScheduledJobParams = { jobId: string };

const STEP_CONFIG = {
  retries: { limit: 5, delay: '5 seconds' as const, backoff: 'exponential' as const },
  timeout: '10 minutes' as const,
};

async function withPrisma<T>(
  database: D1Database,
  operation: (client: ReturnType<typeof createPrismaClient>) => Promise<T>,
) {
  // Workflow phases are idempotent and verify their persisted results before
  // advancing, so they explicitly tolerate Prisma's non-atomic D1 writes.
  const client = createPrismaClient(database, { acknowledgeNonAtomicWrites: true });
  try {
    return await operation(client);
  } finally {
    await client.$disconnect();
  }
}

async function runJobOperation<T>(
  database: D1Database,
  jobId: string,
  phase: string,
  operation: (client: ReturnType<typeof createPrismaClient>) => Promise<T>,
) {
  try {
    const result = await withPrisma(database, operation);
    console.log(JSON.stringify({ message: 'scheduled job phase verified', jobId, phase }));
    return result;
  } catch (error) {
    try {
      await withPrisma(database, async (client) => {
        await recordScheduledJobFailure(client, jobId, error);
      });
    } catch (recordingError) {
      console.error(
        JSON.stringify({
          message: 'failed to record scheduled job failure',
          jobId,
          phase,
          error: recordingError instanceof Error ? recordingError.message : String(recordingError),
        }),
      );
    }
    throw error;
  }
}

async function loadReconciliationJob(client: ReturnType<typeof createPrismaClient>, jobId: string) {
  const { job } = await loadScheduledJob(client, jobId);
  if (job.planJson === null) throw new Error(`Reconciliation job ${jobId} is not prepared`);
  const plan = parseScheduledJobPlan(job.planJson);
  if (plan.type !== 'reconcile-trustee') throw new Error(`Job ${jobId} is not a reconciliation`);
  return { job, plan: plan.reconciliation };
}

export class DonationJobWorkflow extends WorkflowEntrypoint<CloudflareEnv, ScheduledJobParams> {
  async run(event: WorkflowEvent<ScheduledJobParams>, step: WorkflowStep) {
    const jobId = event.payload?.jobId;
    if (typeof jobId !== 'string' || jobId.length === 0) throw new Error('Missing jobId');

    const prepared = await step.do('prepare immutable job plan', STEP_CONFIG, async () => {
      return await runJobOperation(this.env.DB, jobId, 'PREPARED', async (client) => {
        const plan = await prepareScheduledJob(client, jobId);
        return { type: plan.type };
      });
    });

    if (prepared.type !== 'reconcile-trustee') {
      await step.do('execute and verify idempotent job writes', STEP_CONFIG, async () => {
        await runJobOperation(this.env.DB, jobId, 'RUNNING', async (client) => {
          await executeNonReconciliationJob(client, jobId);
        });
        return { jobId };
      });
      await step.do('complete verified database job', STEP_CONFIG, async () => {
        return await runJobOperation(this.env.DB, jobId, 'COMPLETED', async (client) => {
          const completed = await completeScheduledJob(client, jobId);
          return { jobId, status: completed.status };
        });
      });
      return { jobId, status: ScheduledJobStatus.COMPLETED };
    }

    await step.do('record reconciliation header', STEP_CONFIG, async () => {
      await runJobOperation(this.env.DB, jobId, 'PREPARED', async (client) => {
        const { job, plan } = await loadReconciliationJob(client, jobId);
        await recordReconciliation(client, plan, jobId, job.planJson!);
      });
      return { jobId };
    });
    await step.do('record and verify reconciliation credits', STEP_CONFIG, async () => {
      await runJobOperation(this.env.DB, jobId, 'RECORDING_CREDITS', async (client) => {
        const { plan } = await loadReconciliationJob(client, jobId);
        await recordReconciledCredits(client, plan, jobId);
      });
      return { jobId };
    });
    await step.do('record and verify reconciliation debits', STEP_CONFIG, async () => {
      await runJobOperation(this.env.DB, jobId, 'RECORDING_DEBITS', async (client) => {
        const { plan } = await loadReconciliationJob(client, jobId);
        await recordReconciledDebits(client, plan, jobId);
      });
      return { jobId };
    });
    await step.do('update and verify reconciliation advices', STEP_CONFIG, async () => {
      await runJobOperation(this.env.DB, jobId, 'UPDATING_ADVICES', async (client) => {
        const { plan } = await loadReconciliationJob(client, jobId);
        await updateReconciledAdvices(client, plan, jobId);
      });
      return { jobId };
    });
    await step.do('verify and complete reconciliation job', STEP_CONFIG, async () => {
      await runJobOperation(this.env.DB, jobId, 'VERIFYING', async (client) => {
        const { plan } = await loadReconciliationJob(client, jobId);
        await completeReconciliationJob(client, plan, jobId);
      });
      return { jobId, status: ScheduledJobStatus.COMPLETED };
    });
    return { jobId, status: ScheduledJobStatus.COMPLETED };
  }
}

export { DonationScheduler } from '@/system/scheduling/scheduler';

export default {
  fetch: handler.fetch,
  scheduled(controller, env, ctx) {
    ctx.waitUntil(
      getDonationScheduler(env)
        .ensureAlarm(controller.scheduledTime)
        .then((alarm) => {
          console.log(
            JSON.stringify({
              message: 'durable scheduler watchdog completed',
              scheduledTime: new Date(controller.scheduledTime).toISOString(),
              alarm,
            }),
          );
        }),
    );
  },
} satisfies ExportedHandler<CloudflareEnv>;
