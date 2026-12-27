import { z } from 'zod';
import { ReconciliationRunStatus } from '@/database/resources/enums';
import type { Database } from '@/libraries/prisma';
import { adoptPreliminaryReconciliation, recordOverdueRun } from '@/services/banking/overdue';
import { reconciliationPlanSchema, type ReconciliationPlan } from '@/services/banking/plan';
import { prepareReconciliation } from '@/services/banking/reconciliation';
import {
  executeReconciliationPhase,
  finalizePreliminaryReconciliation,
} from '@/services/banking/reconciliation/run';
import type { JobContext, JobPhase } from '@/system/scheduling/definition';

// What the three jobs that reconcile an account have in common.

type StepContext<Plan> = JobContext<{ jobId: string }, Plan>;

/** The steps that match payments and update what is owed. */
export function reconciliationSteps<Plan>(reconciliationOf: (plan: Plan) => ReconciliationPlan) {
  const step =
    (name: 'credits' | 'debits' | 'advices') =>
    async ({ client, input, plan }: StepContext<Plan>) =>
      await executeReconciliationPhase(client, reconciliationOf(plan), name, input.jobId);
  return {
    'reconciliation-header': async ({ client, job, plan }: StepContext<Plan>) =>
      await executeReconciliationPhase(
        client,
        reconciliationOf(plan),
        'header',
        job.id,
        job.planJson,
      ),
    'reconciliation-credits': step('credits'),
    'reconciliation-debits': step('debits'),
    'reconciliation-advices': step('advices'),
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

/** Reconciles, or takes over a shared result, and records how much the job has to chase. */
export function preliminarySteps<Plan extends PreliminaryPlan>(
  overdueTags: (plan: Plan) => string[],
) {
  return {
    ...reconciliationSteps<Plan>((plan) => plan.preliminaryReconciliation),
    'preliminary-finalize': async ({ client, job, plan }: StepContext<Plan>) => {
      const { preliminaryReconciliation: reconciliation } = plan;
      if (plan.sharesReconciliation === true) {
        await adoptPreliminaryReconciliation(client, reconciliation, job.id);
      } else {
        await finalizePreliminaryReconciliation(client, reconciliation, job.id);
      }
      await recordOverdueRun(
        client,
        job.id,
        job.planJson,
        reconciliation.reconciliation.tag,
        overdueTags(plan).length,
      );
    },
  };
}

/** A job that shares a reconciliation leaves out the steps that make one. */
export function skipsSharedReconciliation(plan: PreliminaryPlan, phase: JobPhase) {
  return plan.sharesReconciliation === true && phase.startsWith('reconciliation-');
}
