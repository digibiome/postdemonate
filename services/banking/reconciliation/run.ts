import type { Database } from '@/libraries/prisma';
import type { ReconciliationPlan } from '@/services/banking/types';
import {
  completeReconciliationJob,
  recordReconciledCredits,
  recordReconciledDebits,
  recordReconciliation,
  updateReconciledAdvices,
  verifyReconciliationResult,
} from '@/services/banking/reconciliation/index';
import { ReconciliationRunStatus } from '@/database/resources/enums';

export type ReconciliationPhase = 'header' | 'credits' | 'debits' | 'advices' | 'complete';

export async function executeReconciliationPhase(
  client: Database,
  plan: ReconciliationPlan,
  phase: ReconciliationPhase,
  jobId?: string,
  planJson?: string,
) {
  switch (phase) {
    case 'header':
      await recordReconciliation(client, plan, jobId, planJson);
      return;
    case 'credits':
      await recordReconciledCredits(client, plan, jobId);
      return;
    case 'debits':
      await recordReconciledDebits(client, plan, jobId);
      return;
    case 'advices':
      await updateReconciledAdvices(client, plan, jobId);
      return;
    case 'complete':
      if (jobId === undefined) throw new Error('Reconciliation completion requires jobId');
      await completeReconciliationJob(client, plan, jobId);
      return;
  }
}

export async function finalizePreliminaryReconciliation(
  client: Database,
  plan: ReconciliationPlan,
  jobId: string,
) {
  await verifyReconciliationResult(client, plan, jobId);
  const completedAt = new Date();
  await client.reconciliationRun.updateMany({
    where: { jobId, status: ReconciliationRunStatus.VERIFYING },
    data: {
      status: ReconciliationRunStatus.COMPLETED,
      verifiedAt: completedAt,
      completedAt,
    },
  });
}
