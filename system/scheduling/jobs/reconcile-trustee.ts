import { z } from 'zod';
import { ScheduledJobType } from '@/database/resources/enums';
import { remittancesForTrusteeBankAccount } from '@/services/banking/verification';
import { assertBankAccountReconciliationAvailable } from '@/services/banking/overdue';
import { reconciliationPlanSchema } from '@/services/banking/plan';
import { prepareReconciliation } from '@/services/banking/reconciliation';
import { completeReconciliationJob } from '@/services/banking/reconciliation/run';
import { defineSteppedJob } from '@/system/scheduling/jobs/shared/definition';
import {
  assertNoActiveReconciliation,
  assertNoOlderJob,
  assertPaymentsSimulated,
} from '@/system/scheduling/jobs/shared/readiness';
import { reconciliationSteps } from '@/system/scheduling/jobs/shared/reconciling';

const planSchema = z.object({
  version: z.literal(1),
  type: z.literal('reconcile-trustee'),
  reconciliation: reconciliationPlanSchema,
});

/** Matches the payments of a trustee account to what was owed. */
export const reconcileTrustee = defineSteppedJob({
  type: 'reconcile-trustee',
  recordType: ScheduledJobType.RECONCILIATION,
  code: 'rec',
  title: 'Reconcile the trustee account',
  target: 'bankAccountId',
  schedule: {
    owner: 'trustee',
    frequency: (account) => account.reconciliationFrequency,
    tasks: ({ id, tag }) => [{ id, key: `reconciliation-${tag}` }],
  },
  dispatchOrder: 'after-payments',
  plan: planSchema,
  async prepare(client, input) {
    const { bankAccountId, jobId } = input;
    const scheduledAt = new Date(input.scheduledAt);
    await assertNoActiveReconciliation(client, input);
    await assertNoOlderJob(client, ScheduledJobType.RECONCILIATION, input, 'reconciliation');
    await assertBankAccountReconciliationAvailable(client, bankAccountId, jobId);
    await assertPaymentsSimulated(client, 'settlement', bankAccountId, scheduledAt);
    const merchants = await client.merchant.findMany({
      where: remittancesForTrusteeBankAccount(bankAccountId).merchant,
      select: { id: true },
    });
    for (const { id } of merchants) {
      await assertPaymentsSimulated(client, 'remittance', id, scheduledAt);
    }
    return { reconciliation: await prepareReconciliation(client, bankAccountId, scheduledAt) };
  },
  steps: {
    ...reconciliationSteps<z.infer<typeof planSchema>>((plan) => plan.reconciliation),
    'reconciliation-complete': async ({ client, input, plan }) =>
      await completeReconciliationJob(client, plan.reconciliation, input.jobId),
  },
});
