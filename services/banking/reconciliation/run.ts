import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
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
  tx: TransactionClient,
  plan: ReconciliationPlan,
  phase: ReconciliationPhase,
  jobId?: string,
  planJson?: string,
) {
  switch (phase) {
    case 'header':
      await recordReconciliation(tx, plan, jobId, planJson);
      return;
    case 'credits':
      await recordReconciledCredits(tx, plan, jobId);
      return;
    case 'debits':
      await recordReconciledDebits(tx, plan, jobId);
      return;
    case 'advices':
      await updateReconciledAdvices(tx, plan, jobId);
      return;
    case 'complete':
      if (jobId === undefined) throw new Error('Reconciliation completion requires jobId');
      await completeReconciliationJob(tx, plan, jobId);
      return;
  }
}

export async function runPreliminaryReconciliation(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId: string,
  planJson: string,
) {
  await executeReconciliationPhase(tx, plan, 'header', jobId, planJson);
  await executeReconciliationPhase(tx, plan, 'credits', jobId);
  await executeReconciliationPhase(tx, plan, 'debits', jobId);
  await executeReconciliationPhase(tx, plan, 'advices', jobId);
}

export async function finalizePreliminaryReconciliation(
  tx: TransactionClient,
  plan: ReconciliationPlan,
  jobId: string,
) {
  await verifyReconciliationResult(tx, plan, jobId);
  const completedAt = new Date();
  await tx.reconciliationRun.updateMany({
    where: { jobId, status: ReconciliationRunStatus.VERIFYING },
    data: {
      status: ReconciliationRunStatus.COMPLETED,
      verifiedAt: completedAt,
      completedAt,
    },
  });
}
