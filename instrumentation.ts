import { prisma, scheduler } from '@/libraries/globals';
import { acknowledgementReconciliation } from '@/schedules/acknowledgement-reconciliation';
import { remittanceAdvice } from '@/schedules/remittance-advice';
import { remittanceSimulation } from '@/schedules/remittance-simulation';
import { remittanceReconciliation } from '@/schedules/remittance-reconciliation';
import { settlementSchedule } from '@/schedules/settlement-schedule';
import { settlementSimulation } from '@/schedules/settlement-simulation';
import { settlementReconciliation } from '@/schedules/settlement-reconciliation';

const partnerships = await prisma.partnership.findMany({
  relationLoadStrategy: 'join',
  select: {
    id: true,
    merchantId: true,
    merchant: {
      select: {
        acknowledgementFrequency: true,
        remittanceAdviceFrequency: true,
        remittanceSimulation: {
          select: {
            remittanceFrequency: true,
          },
        },
      },
    },
  },
});
const trusteeAccount = await prisma.bankAccount.findFirst({
  where: {
    id: 1,
  },
  select: {
    remittanceReconciliationFrequency: true,
    settlementScheduleFrequency: true,
    settlementReconciliationFrequency: true,
    settlementSimulation: {
      select: {
        settlementFrequency: true,
      },
    },
  },
});
async function main() {
  for (const partnership of partnerships) {
    acknowledgementReconciliation(
      partnership.id,
      partnership.merchant.acknowledgementFrequency || '',
    );
    remittanceAdvice(partnership.merchantId, partnership.merchant.remittanceAdviceFrequency || '');
    remittanceSimulation(
      partnership.merchantId,
      partnership.merchant.remittanceSimulation?.remittanceFrequency || '',
    );
  }
  remittanceReconciliation(trusteeAccount?.remittanceReconciliationFrequency || '');
  settlementSchedule(trusteeAccount?.settlementScheduleFrequency || '');
  settlementSimulation(trusteeAccount?.settlementSimulation?.settlementFrequency || '');
  settlementReconciliation(trusteeAccount?.settlementReconciliationFrequency || '');
  scheduler.startAll();
}
await main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // close Prisma Client at the end
    await prisma.$disconnect();
  });
