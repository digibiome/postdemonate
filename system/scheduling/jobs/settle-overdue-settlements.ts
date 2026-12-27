import { z } from 'zod';
import { ScheduledJobType } from '@/database/resources/enums';
import {
  assertBankAccountReconciliationAvailable,
  completeOverduePipelineJob,
  markOverdueSettlements,
  prepareOverdueSettlementTags,
  withoutPaidAdvices,
} from '@/services/banking/overdue';
import { defineSteppedJob } from '@/system/scheduling/definition';
import { assertPaymentsSimulated } from '@/system/scheduling/readiness';
import {
  preliminaryReconciliationFields,
  preliminarySteps,
  preparePreliminaryReconciliation,
  skipsSharedReconciliation,
} from '@/system/scheduling/reconciling';

const planSchema = z.object({
  version: z.literal(1),
  type: z.literal('settle-overdue-settlements'),
  ...preliminaryReconciliationFields,
  overdueSettlementTags: z.array(z.string()),
});

/** Reconciles first, then flags the payments to charities that are still not made. */
export const settleOverdueSettlements = defineSteppedJob({
  type: 'settle-overdue-settlements',
  recordType: ScheduledJobType.SETTLEMENT_OVERDUE_SETTLEMENT,
  code: 'settler',
  title: 'Flag overdue payments to charities',
  target: 'bankAccountId',
  schedule: {
    owner: 'trustee',
    frequency: (account) => account.overdueSettlementFrequency,
    tasks: ({ id, tag }) => [{ id, key: `settler-${tag}` }],
  },
  dispatchOrder: 'after-payments',
  plan: planSchema,
  async prepare(client, { bankAccountId, jobId, ...input }) {
    const scheduledAt = new Date(input.scheduledAt);
    await assertBankAccountReconciliationAvailable(client, bankAccountId, jobId);
    await assertPaymentsSimulated(client, 'settlement', bankAccountId, scheduledAt);
    const plan = await preparePreliminaryReconciliation(client, bankAccountId, scheduledAt);
    return {
      ...plan,
      overdueSettlementTags: withoutPaidAdvices(
        await prepareOverdueSettlementTags(client, bankAccountId, scheduledAt),
        plan.preliminaryReconciliation.debits.advices,
      ),
    };
  },
  steps: {
    ...preliminarySteps<z.infer<typeof planSchema>>((plan) => plan.overdueSettlementTags),
    'mark-overdue': async ({ client, input, plan }) =>
      await markOverdueSettlements(client, plan, input.jobId),
    'overdue-complete': async ({ client, input, plan }) =>
      await completeOverduePipelineJob(client, plan, input.jobId),
  },
  skips: skipsSharedReconciliation,
});
