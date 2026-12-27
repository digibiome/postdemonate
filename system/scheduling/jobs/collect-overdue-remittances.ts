import { z } from 'zod';
import { ScheduledJobType } from '@/database/resources/enums';
import { resolveMerchantTrusteeAccount } from '@/domain/verification/banking';
import {
  assertBankAccountReconciliationAvailable,
  completeOverduePipelineJob,
  markOverdueRemittances,
  prepareOverdueRemittanceTags,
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
  type: z.literal('collect-overdue-remittances'),
  bankAccountId: z.int(),
  ...preliminaryReconciliationFields,
  overdueRemittanceTags: z.array(z.string()),
});

/** Reconciles first, then reminds a merchant of the remittances that are still not paid. */
export const collectOverdueRemittances = defineSteppedJob({
  type: 'collect-overdue-remittances',
  recordType: ScheduledJobType.REMITTANCE_OVERDUE_COLLECTION,
  code: 'collect',
  title: 'Chase overdue remittances',
  target: 'merchantId',
  schedule: {
    owner: 'merchant',
    frequency: (merchant) => merchant.overdueRemittanceFrequency,
    tasks: ({ id, tag }) => [{ id, key: `collect-${tag}` }],
  },
  dispatchOrder: 'after-payments',
  plan: planSchema,
  async prepare(client, { merchantId, jobId, ...input }) {
    const scheduledAt = new Date(input.scheduledAt);
    const bankAccountId = await resolveMerchantTrusteeAccount(client, merchantId);
    await assertBankAccountReconciliationAvailable(client, bankAccountId, jobId);
    await assertPaymentsSimulated(client, 'remittance', merchantId, scheduledAt);
    const plan = await preparePreliminaryReconciliation(client, bankAccountId, scheduledAt);
    return {
      bankAccountId,
      ...plan,
      overdueRemittanceTags: withoutPaidAdvices(
        await prepareOverdueRemittanceTags(client, merchantId, scheduledAt),
        plan.preliminaryReconciliation.credits.advices,
      ),
    };
  },
  steps: {
    ...preliminarySteps<z.infer<typeof planSchema>>((plan) => plan.overdueRemittanceTags),
    'mark-overdue': async ({ client, input, plan }) =>
      await markOverdueRemittances(client, plan, input.jobId),
    'overdue-complete': async ({ client, input, plan }) =>
      await completeOverduePipelineJob(client, plan, input.jobId),
  },
  skips: skipsSharedReconciliation,
});
