import { z } from 'zod';
import { ScheduledJobType } from '@/database/resources/enums';
import { inTransaction } from '@/libraries/prisma';
import {
  issueCharitySettlements,
  prepareCharitySettlementIssuance,
  verifyCharitySettlementIssuance,
} from '@/services/delivery/settlement';
import { settlementIssuancePlanSchema } from '@/services/delivery/types';
import { defineJob } from '@/system/scheduling/jobs/shared/definition';
import { assertNoOlderJob } from '@/system/scheduling/jobs/shared/readiness';

/** Schedules the payment of received donations to their charities. */
export const issueTrusteeSettlements = defineJob({
  type: 'issue-trustee-settlements',
  recordType: ScheduledJobType.SETTLEMENT_ISSUANCE,
  code: 'settlement',
  title: 'Schedule payments to charities',
  target: 'bankAccountId',
  schedule: {
    owner: 'trustee',
    frequency: (account) => account.settlementAdviceFrequency,
    tasks: ({ id, tag }) => [{ id, key: `settlement-${tag}` }],
  },
  dispatchOrder: 'first',
  plan: z.object({
    version: z.literal(1),
    type: z.literal('issue-trustee-settlements'),
    ...settlementIssuancePlanSchema.shape,
  }),
  async prepare(client, input) {
    await assertNoOlderJob(
      client,
      ScheduledJobType.SETTLEMENT_ISSUANCE,
      input,
      'settlement issuance',
    );
    return await prepareCharitySettlementIssuance(
      client,
      input.bankAccountId,
      new Date(input.scheduledAt),
      input.jobId,
    );
  },
  async run({ client, plan }) {
    // A settlement without its donations would be paid, and the next job would settle them again.
    await inTransaction(client, async (tx) => {
      await issueCharitySettlements(tx, plan);
      await verifyCharitySettlementIssuance(tx, plan);
    });
    return plan.paymentSchedule?.tag ?? 'zero-work';
  },
  async verify({ client, input, plan }, resultKey) {
    if (resultKey !== (plan.paymentSchedule?.tag ?? 'zero-work')) {
      throw new Error(`Settlement issuance ${input.jobId} has an incorrect result key`);
    }
    return await verifyCharitySettlementIssuance(client, plan);
  },
});
