import { z } from 'zod';
import { ScheduledJobType } from '@/database/resources/enums';
import { resolveMerchantTrusteeAccount } from '@/services/banking/verification';
import {
  assertBankAccountReconciliationAvailable,
  prepareOverdueTags,
} from '@/services/banking/overdue';
import { incoming } from '@/services/banking/sides';
import { defineSteppedJob } from '@/system/scheduling/jobs/shared/definition';
import { assertPaymentsSimulated } from '@/system/scheduling/jobs/shared/readiness';
import {
  overdueSteps,
  preliminaryReconciliationFields,
  preparePreliminaryReconciliation,
  skipsSharedReconciliation,
} from '@/system/scheduling/jobs/shared/reconciling';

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
      overdueRemittanceTags: await prepareOverdueTags(
        client,
        incoming,
        merchantId,
        scheduledAt,
        plan.preliminaryReconciliation.credits.advices,
      ),
    };
  },
  steps: overdueSteps<z.infer<typeof planSchema>>(incoming, (plan) => plan.overdueRemittanceTags),
  skips: skipsSharedReconciliation,
});
