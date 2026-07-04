import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from 'cloudflare:workers';
import { ScheduledJobStatus } from '@/database/resources/enums';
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
  executeNonReconciliationJob,
  loadScheduledJob,
  parseScheduledJobPlan,
  prepareScheduledJob,
  recordScheduledJobFailure,
  type ScheduledJobPlan,
} from '@/system/scheduling/jobs';
import { isPhasedPipelineJob } from '@/system/scheduling/types';

export type ScheduledJobParams = { jobId: string };

const STEP_CONFIG = {
  retries: { limit: 5, delay: '5 seconds' as const, backoff: 'exponential' as const },
  timeout: '10 minutes' as const,
};

async function withPrisma<T>(
  database: D1Database,
  operation: (client: ReturnType<typeof createPrismaClient>) => Promise<T>,
) {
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
    console.dir({ message: 'scheduled job phase verified', jobId, phase });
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

async function loadPipelineJob(client: ReturnType<typeof createPrismaClient>, jobId: string) {
  const { job } = await loadScheduledJob(client, jobId);
  if (job.planJson === null) throw new Error(`Pipeline job ${jobId} is not prepared`);
  const plan = parseScheduledJobPlan(job.planJson);
  if (
    plan.type !== 'reconcile-trustee' &&
    plan.type !== 'collect-overdue-remittances' &&
    plan.type !== 'settle-overdue-settlements'
  ) {
    throw new Error(`Job ${jobId} is not a phased pipeline job`);
  }
  return { job, plan };
}

function reconciliationPlanFromJob(plan: ScheduledJobPlan) {
  if (plan.type === 'reconcile-trustee') return plan.reconciliation;
  if (plan.type === 'collect-overdue-remittances' || plan.type === 'settle-overdue-settlements') {
    return plan.preliminaryReconciliation;
  }
  throw new Error('Not a reconciliation pipeline plan');
}

function expectedOverdueCount(plan: ScheduledJobPlan) {
  if (plan.type === 'collect-overdue-remittances') return plan.overdueRemittanceTags.length;
  if (plan.type === 'settle-overdue-settlements') return plan.overdueSettlementTags.length;
  return 0;
}

async function runStandaloneReconciliationSteps(
  database: D1Database,
  jobId: string,
  step: WorkflowStep,
) {
  await step.do('record reconciliation header', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'PREPARED', async (client) => {
      const { job, plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(
        client,
        reconciliationPlanFromJob(plan),
        'header',
        jobId,
        job.planJson!,
      );
    });
    return { jobId };
  });
  await step.do('record and verify reconciliation credits', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'RECORDING_CREDITS', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'credits', jobId);
    });
    return { jobId };
  });
  await step.do('record and verify reconciliation debits', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'RECORDING_DEBITS', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'debits', jobId);
    });
    return { jobId };
  });
  await step.do('update and verify reconciliation advices', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'UPDATING_ADVICES', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'advices', jobId);
    });
    return { jobId };
  });
  await step.do('verify and complete reconciliation job', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'VERIFYING', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'complete', jobId);
    });
    return { jobId, status: ScheduledJobStatus.COMPLETED };
  });
}

async function runPreliminaryReconciliationSteps(
  database: D1Database,
  jobId: string,
  step: WorkflowStep,
) {
  await step.do('record preliminary reconciliation header', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'PREPARED', async (client) => {
      const { job, plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(
        client,
        reconciliationPlanFromJob(plan),
        'header',
        jobId,
        job.planJson!,
      );
    });
    return { jobId };
  });
  await step.do('record preliminary reconciliation credits', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'RECORDING_CREDITS', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'credits', jobId);
    });
    return { jobId };
  });
  await step.do('record preliminary reconciliation debits', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'RECORDING_DEBITS', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'debits', jobId);
    });
    return { jobId };
  });
  await step.do('update preliminary reconciliation advices', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'UPDATING_ADVICES', async (client) => {
      const { plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), 'advices', jobId);
    });
    return { jobId };
  });
  await step.do('finalize preliminary reconciliation', STEP_CONFIG, async () => {
    await runJobOperation(database, jobId, 'PRELIMINARY_RECONCILIATION', async (client) => {
      const { job, plan } = await loadPipelineJob(client, jobId);
      const reconciliationPlan = reconciliationPlanFromJob(plan);
      await finalizePreliminaryReconciliation(client, reconciliationPlan, jobId);
      await recordOverdueRun(
        client,
        jobId,
        job.planJson!,
        reconciliationPlan.reconciliation.tag,
        expectedOverdueCount(plan),
      );
    });
    return { jobId };
  });
}

/** Bank reconciliation and overdue pipeline workflows share phased execution. */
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

    if (!isPhasedPipelineJob(prepared.type)) {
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

    if (prepared.type === 'reconcile-trustee') {
      await runStandaloneReconciliationSteps(this.env.DB, jobId, step);
      return { jobId, status: ScheduledJobStatus.COMPLETED };
    }

    await runPreliminaryReconciliationSteps(this.env.DB, jobId, step);

    if (prepared.type === 'collect-overdue-remittances') {
      await step.do('mark overdue remittances', STEP_CONFIG, async () => {
        await runJobOperation(this.env.DB, jobId, 'MARKING_OVERDUE', async (client) => {
          const { plan } = await loadPipelineJob(client, jobId);
          if (plan.type !== 'collect-overdue-remittances') {
            throw new Error(`Job ${jobId} is not an overdue remittance collection`);
          }
          await markOverdueRemittances(client, plan, jobId);
        });
        return { jobId };
      });
    } else {
      await step.do('mark overdue settlements', STEP_CONFIG, async () => {
        await runJobOperation(this.env.DB, jobId, 'MARKING_OVERDUE', async (client) => {
          const { plan } = await loadPipelineJob(client, jobId);
          if (plan.type !== 'settle-overdue-settlements') {
            throw new Error(`Job ${jobId} is not an overdue settlement pipeline`);
          }
          await markOverdueSettlements(client, plan, jobId);
        });
        return { jobId };
      });
    }

    await step.do('verify and complete overdue pipeline job', STEP_CONFIG, async () => {
      await runJobOperation(this.env.DB, jobId, 'COMPLETED', async (client) => {
        const { plan } = await loadPipelineJob(client, jobId);
        if (
          plan.type !== 'collect-overdue-remittances' &&
          plan.type !== 'settle-overdue-settlements'
        ) {
          throw new Error(`Job ${jobId} is not an overdue pipeline`);
        }
        await completeOverduePipelineJob(client, plan, jobId);
      });
      return { jobId, status: ScheduledJobStatus.COMPLETED };
    });

    return { jobId, status: ScheduledJobStatus.COMPLETED };
  }
}
