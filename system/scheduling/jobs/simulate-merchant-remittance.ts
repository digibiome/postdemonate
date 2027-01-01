import { z } from 'zod';
import { RemittanceStatus, ScheduledJobType } from '@/database/resources/enums';
import { resolveMerchantTrusteeAccount } from '@/services/banking/verification';
import { defineJob } from '@/system/scheduling/jobs/shared/definition';
import {
  recordSimulatedPayments,
  simulatedPaymentSchema,
  verifySimulatedPayments,
} from '@/system/simulation/payment';

/** Makes the bank payments that a merchant's remittances ask for. Only the demo has this. */
export const simulateMerchantRemittance = defineJob({
  type: 'simulate-merchant-remittance',
  recordType: ScheduledJobType.REMITTANCE_SIMULATION,
  code: 'inbound',
  title: 'Simulate the merchant paying',
  target: 'merchantId',
  schedule: {
    owner: 'merchant',
    frequency: (merchant) => merchant.remittanceSimulation?.remittanceFrequency,
    tasks: ({ id, tag }) => [{ id, key: `inbound-${tag}` }],
  },
  dispatchOrder: 'after-issuing',
  plan: z.object({
    version: z.literal(1),
    type: z.literal('simulate-merchant-remittance'),
    items: z.array(simulatedPaymentSchema),
  }),
  async prepare(client, { merchantId }) {
    const bankAccountId = await resolveMerchantTrusteeAccount(client, merchantId);
    const remittances = await client.remittance.findMany({
      where: {
        merchantId,
        amount: { gt: 0 },
        status: {
          in: [RemittanceStatus.ISSUED, RemittanceStatus.DELAYED, RemittanceStatus.INCOMPLETE],
        },
      },
      orderBy: { tag: 'asc' },
      select: { tag: true, amount: true },
    });
    return {
      items: remittances.map(({ tag, amount }) => ({
        simulationKey: tag,
        sourceTag: tag,
        amount,
        bankAccountId,
      })),
    };
  },
  async run({ client, plan }) {
    await recordSimulatedPayments(client.credit, plan.items);
    return `credits:${plan.items.length}`;
  },
  async verify({ client, plan }) {
    const credits = await verifySimulatedPayments(client.credit, plan.items);
    return { expected: { credits: plan.items.length }, actual: { credits } };
  },
});
