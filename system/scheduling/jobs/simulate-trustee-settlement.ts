import { z } from 'zod';
import { ScheduledJobType, SettlementStatus } from '@/database/resources/enums';
import { defineJob } from '@/system/scheduling/jobs/shared/definition';
import {
  recordSimulatedPayments,
  simulatedPaymentSchema,
  verifySimulatedPayments,
} from '@/system/simulation/payment';

/** Makes the bank payments that the trustee owes the charities. Only the demo has this. */
export const simulateTrusteeSettlement = defineJob({
  type: 'simulate-trustee-settlement',
  recordType: ScheduledJobType.SETTLEMENT_SIMULATION,
  code: 'outbound',
  title: 'Simulate the trustee paying',
  target: 'bankAccountId',
  schedule: {
    owner: 'trustee',
    frequency: (account) => account.settlementSimulation?.settlementFrequency,
    tasks: ({ id, tag }) => [{ id, key: `outbound-${tag}` }],
  },
  dispatchOrder: 'after-issuing',
  plan: z.object({
    version: z.literal(1),
    type: z.literal('simulate-trustee-settlement'),
    items: z.array(simulatedPaymentSchema),
  }),
  async prepare(client, { bankAccountId }) {
    const settlements = await client.settlement.findMany({
      where: {
        trusteeAccountId: bankAccountId,
        status: {
          in: [
            SettlementStatus.SCHEDULED,
            SettlementStatus.PARTIAL,
            SettlementStatus.PENDING,
            SettlementStatus.INCOMPLETE,
          ],
        },
      },
      orderBy: { tag: 'asc' },
      select: { tag: true, amount: true },
    });
    return {
      items: settlements.map(({ tag, amount }) => ({
        simulationKey: tag,
        sourceTag: tag,
        amount,
        bankAccountId,
      })),
    };
  },
  async run({ client, plan }) {
    await recordSimulatedPayments(client.debit, plan.items);
    return `debits:${plan.items.length}`;
  },
  async verify({ client, plan }) {
    const debits = await verifySimulatedPayments(client.debit, plan.items);
    return { expected: { debits: plan.items.length }, actual: { debits } };
  },
});
