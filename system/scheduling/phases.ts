import type { PrismaClient } from '@/database/resources/client';
import { getPrisma } from '@/libraries/prisma';
import type { JobPhase } from '@/system/scheduling/definition';
import { jobDefinition, type ScheduledJobPlan } from '@/system/scheduling/jobs';
import { loadScheduledJob, prepareScheduledJob } from '@/system/scheduling/plans';
import { recordJobFailure } from '@/repositories/scheduled-job';

/** The ordered phases that follow preparation for a job's plan. */
function jobPhasesFor(plan: ScheduledJobPlan) {
  const { steps, skips } = jobDefinition(plan.type);
  const phases = Object.keys(steps) as JobPhase[];
  return phases.filter((phase) => skips?.(plan, phase) !== true);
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

async function executePhase(client: PrismaClient, jobId: string, phase: JobPhase) {
  const { job, input, plan } = await loadScheduledJob(client, jobId);
  const { planJson } = job;
  if (planJson === null || plan === null) {
    throw new Error(`Scheduled job ${jobId} is not prepared`);
  }
  const step = jobDefinition(input.type).steps[phase];
  if (step === undefined) throw new Error(`Job ${jobId} has no phase ${phase}`);
  await step({ client, job: { ...job, planJson }, input, plan });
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
      await recordJobFailure(client, jobId, error);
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
