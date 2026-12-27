import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import {
  adoptPreliminaryReconciliation,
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
  reconciliationPlanFromJob,
  recordScheduledJobFailure,
  type ScheduledJobPlan,
} from '@/system/scheduling/jobs';
import { isPhasedPipelineJob } from '@/system/scheduling/types';

/**
 * One durable step of a scheduled job. Every phase is idempotent and verifies
 * its writes, so a workflow may retry or replay any phase safely.
 */
export type JobPhase =
  | 'execute'
  | 'complete'
  | 'reconciliation-header'
  | 'reconciliation-credits'
  | 'reconciliation-debits'
  | 'reconciliation-advices'
  | 'reconciliation-complete'
  | 'preliminary-finalize'
  | 'mark-overdue'
  | 'overdue-complete';

const RECONCILIATION_PHASES: JobPhase[] = [
  'reconciliation-header',
  'reconciliation-credits',
  'reconciliation-debits',
  'reconciliation-advices',
];

/** The ordered phases that follow preparation for a job's plan. */
export function jobPhasesFor(plan: ScheduledJobPlan): JobPhase[] {
  if (!isPhasedPipelineJob(plan.type)) return ['execute', 'complete'];
  if (plan.type === 'reconcile-trustee') {
    return [...RECONCILIATION_PHASES, 'reconciliation-complete'];
  }
  const overduePhases: JobPhase[] = ['preliminary-finalize', 'mark-overdue', 'overdue-complete'];
  return sharesReconciliation(plan) ? overduePhases : [...RECONCILIATION_PHASES, ...overduePhases];
}

/** The ScheduledJobRun phase label recorded with failures, for operator diagnosis. */
const PHASE_LABELS: Record<JobPhase | 'prepare', string> = {
  prepare: 'PREPARED',
  execute: 'RUNNING',
  complete: 'COMPLETED',
  'reconciliation-header': 'PREPARED',
  'reconciliation-credits': 'RECORDING_CREDITS',
  'reconciliation-debits': 'RECORDING_DEBITS',
  'reconciliation-advices': 'UPDATING_ADVICES',
  'reconciliation-complete': 'VERIFYING',
  'preliminary-finalize': 'PRELIMINARY_RECONCILIATION',
  'mark-overdue': 'MARKING_OVERDUE',
  'overdue-complete': 'COMPLETED',
};

async function loadPipelineJob(client: PrismaClient, jobId: string) {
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

function sharesReconciliation(plan: ScheduledJobPlan) {
  return 'sharesReconciliation' in plan && plan.sharesReconciliation === true;
}

function expectedOverdueCount(plan: ScheduledJobPlan) {
  if (plan.type === 'collect-overdue-remittances') return plan.overdueRemittanceTags.length;
  if (plan.type === 'settle-overdue-settlements') return plan.overdueSettlementTags.length;
  return 0;
}

async function executePhase(client: PrismaClient, jobId: string, phase: JobPhase) {
  switch (phase) {
    case 'execute':
      await executeNonReconciliationJob(client, jobId);
      return;
    case 'complete':
      await completeScheduledJob(client, jobId);
      return;
    case 'reconciliation-header': {
      const { job, plan } = await loadPipelineJob(client, jobId);
      await executeReconciliationPhase(
        client,
        reconciliationPlanFromJob(plan),
        'header',
        jobId,
        job.planJson!,
      );
      return;
    }
    case 'reconciliation-credits':
    case 'reconciliation-debits':
    case 'reconciliation-advices':
    case 'reconciliation-complete': {
      const { plan } = await loadPipelineJob(client, jobId);
      const name = phase.replace('reconciliation-', '') as
        | 'credits'
        | 'debits'
        | 'advices'
        | 'complete';
      await executeReconciliationPhase(client, reconciliationPlanFromJob(plan), name, jobId);
      return;
    }
    case 'preliminary-finalize': {
      const { job, plan } = await loadPipelineJob(client, jobId);
      const reconciliationPlan = reconciliationPlanFromJob(plan);
      if (sharesReconciliation(plan)) {
        await adoptPreliminaryReconciliation(client, reconciliationPlan, jobId);
      } else {
        await finalizePreliminaryReconciliation(client, reconciliationPlan, jobId);
      }
      await recordOverdueRun(
        client,
        jobId,
        job.planJson!,
        reconciliationPlan.reconciliation.tag,
        expectedOverdueCount(plan),
      );
      return;
    }
    case 'mark-overdue': {
      const { plan } = await loadPipelineJob(client, jobId);
      if (plan.type === 'collect-overdue-remittances') {
        await markOverdueRemittances(client, plan, jobId);
      } else if (plan.type === 'settle-overdue-settlements') {
        await markOverdueSettlements(client, plan, jobId);
      } else {
        throw new Error(`Job ${jobId} is not an overdue pipeline`);
      }
      return;
    }
    case 'overdue-complete': {
      const { plan } = await loadPipelineJob(client, jobId);
      if (
        plan.type !== 'collect-overdue-remittances' &&
        plan.type !== 'settle-overdue-settlements'
      ) {
        throw new Error(`Job ${jobId} is not an overdue pipeline`);
      }
      await completeOverduePipelineJob(client, plan, jobId);
      return;
    }
  }
}

async function withFailureRecording<T>(
  client: PrismaClient,
  jobId: string,
  phase: JobPhase | 'prepare',
  operation: () => Promise<T>,
) {
  try {
    const result = await operation();
    console.dir({ message: 'scheduled job phase verified', jobId, phase: PHASE_LABELS[phase] });
    return result;
  } catch (error) {
    try {
      await recordScheduledJobFailure(client, jobId, error);
    } catch (recordingError) {
      console.error(
        JSON.stringify({
          message: 'failed to record scheduled job failure',
          jobId,
          phase: PHASE_LABELS[phase],
          error: recordingError instanceof Error ? recordingError.message : String(recordingError),
        }),
      );
    }
    throw error;
  }
}

/** Freezes the job's immutable plan and returns the phases that remain. */
export async function prepareJob(jobId: string, client: PrismaClient = getPrisma()) {
  return await withFailureRecording(client, jobId, 'prepare', async () => {
    const plan = await prepareScheduledJob(client, jobId);
    return { type: plan.type, phases: jobPhasesFor(plan) };
  });
}

/** Runs one idempotent, verified phase of a prepared job. */
export async function runJobPhase(
  jobId: string,
  phase: JobPhase,
  client: PrismaClient = getPrisma(),
) {
  await withFailureRecording(client, jobId, phase, () => executePhase(client, jobId, phase));
}
