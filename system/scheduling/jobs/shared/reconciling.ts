import { z } from 'zod';
import { ReconciliationRunStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import {
  adoptPreliminaryReconciliation,
  completeOverdueJob,
  markOverdue,
  recordOverdueRun,
  type OverdueWork,
} from '@/services/banking/overdue';
import { reconciliationPlanSchema, type ReconciliationPlan } from '@/services/banking/plan';
import { prepareReconciliation } from '@/services/banking/reconciliation';
import {
  completeReconciliationRun,
  recordCredits,
  recordDebits,
  startReconciliationRun,
  updateAdvices,
} from '@/services/banking/reconciliation/run';
import type { BankingSide } from '@/services/banking/sides';
import type { JobContext, JobPhase } from '@/system/scheduling/jobs/shared/definition';

// What the three jobs that reconcile an account have in common.

type StepContext<Plan> = JobContext<{ jobId: string }, Plan>;

/** The steps that match payments and update what is owed. */
export function reconciliationSteps<Plan>(reconciliationOf: (plan: Plan) => ReconciliationPlan) {
  return {
    'reconciliation-header': async ({ client, job, plan }: StepContext<Plan>) =>
      await startReconciliationRun(client, reconciliationOf(plan), job.id, job.planJson),
    'reconciliation-credits': async ({ client, input, plan }: StepContext<Plan>) =>
      await recordCredits(client, reconciliationOf(plan), input.jobId),
    'reconciliation-debits': async ({ client, input, plan }: StepContext<Plan>) =>
      await recordDebits(client, reconciliationOf(plan), input.jobId),
    'reconciliation-advices': async ({ client, input, plan }: StepContext<Plan>) =>
      await updateAdvices(client, reconciliationOf(plan), input.jobId),
  };
}

/** The plan fields of a job that reconciles before it looks for overdue payments. */
export const preliminaryReconciliationFields = {
  preliminaryReconciliation: reconciliationPlanSchema,
  /** Another job of the same minute and account already ran this reconciliation. */
  sharesReconciliation: z.boolean().optional(),
};

type PreliminaryPlan = {
  preliminaryReconciliation: ReconciliationPlan;
  sharesReconciliation?: boolean;
};

/** A plan stored with a reconciliation, whichever job ran it. */
const storedReconciliationSchema = z
  .union([
    z.object({ reconciliation: reconciliationPlanSchema }),
    z.object({ preliminaryReconciliation: reconciliationPlanSchema }),
  ])
  .transform((plan) =>
    'reconciliation' in plan ? plan.reconciliation : plan.preliminaryReconciliation,
  );

/**
 * Shops that pay into the same account are collected from in the same minute, and an account
 * is reconciled once a minute at most. The first job reconciles; the others use its result.
 */
export async function preparePreliminaryReconciliation(
  client: Database,
  bankAccountId: number,
  scheduledAt: Date,
): Promise<PreliminaryPlan> {
  const completed = await client.reconciliationRun.findFirst({
    where: {
      status: ReconciliationRunStatus.COMPLETED,
      reconciliation: { bankAccountId, createdAt: scheduledAt },
    },
    select: { planJson: true },
  });
  if (completed !== null) {
    return {
      preliminaryReconciliation: storedReconciliationSchema.parse(JSON.parse(completed.planJson)),
      sharesReconciliation: true,
    };
  }
  return {
    preliminaryReconciliation: await prepareReconciliation(client, bankAccountId, scheduledAt),
  };
}

/** Reconciles, or takes over a shared result, and then marks what is late in one direction. */
export function overdueSteps<Plan extends PreliminaryPlan>(
  side: BankingSide,
  overdueTagsOf: (plan: Plan) => string[],
) {
  const workOf = (plan: Plan): OverdueWork => ({
    side,
    reconciliation: plan.preliminaryReconciliation.reconciliation,
    overdueTags: overdueTagsOf(plan),
  });
  return {
    ...reconciliationSteps<Plan>((plan) => plan.preliminaryReconciliation),
    'preliminary-finalize': async ({ client, job, plan }: StepContext<Plan>) => {
      if (plan.sharesReconciliation === true) {
        await adoptPreliminaryReconciliation(client, plan.preliminaryReconciliation, job.id);
      } else {
        await completeReconciliationRun(client, plan.preliminaryReconciliation, job.id);
      }
      await recordOverdueRun(client, workOf(plan), job.id, job.planJson);
    },
    'mark-overdue': async ({ client, input, plan }: StepContext<Plan>) =>
      await markOverdue(client, workOf(plan), input.jobId),
    'overdue-complete': async ({ client, input, plan }: StepContext<Plan>) =>
      await completeOverdueJob(client, workOf(plan), input.jobId),
  };
}

/** A job that shares a reconciliation leaves out the steps that make one. */
export function skipsSharedReconciliation(plan: PreliminaryPlan, phase: JobPhase) {
  return plan.sharesReconciliation === true && phase.startsWith('reconciliation-');
}
