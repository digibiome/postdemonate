import { prisma } from '@/libraries/prisma';
import { cronbee } from 'cronbee';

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
          }
        }
      }
    }
  }
})
const trusteeAccount = await prisma.bankAccount.findFirst({
  where: {
    id: 1,
  },
  select: {
    settlementScheduleFrequency: true,
    settlementReconciliationFrequency: true,
    settlementSimulation: {
      select: {
        settlementFrequency: true,
      }
    }
  }
})
async function acknowledgementReconciliation(
  partnershipId: number,
  acknowledgementFrequency: string,
) {
  return await cronbee.ensure({
    taskName: `ack-${partnershipId}`,
    taskRun: `pnpm dlx tsx schedules/acknowledgement-reconciliation.ts --partnership-id ${partnershipId}`,
    cron: String(acknowledgementFrequency),
  });
}
async function remittanceAdvice(
  merchantId: number,
  remittanceAdviceFrequency: string,
) {
  return await cronbee.ensure({
    taskName: `rem-${merchantId}`,
    taskRun: `pnpm dlx tsx schedules/remittance-advice.ts --merchant-id ${merchantId}`,
    cron: String(remittanceAdviceFrequency),
  });
}
async function remittanceSimulation(
  merchantId: number,
  remittanceFrequency: string,
) {
  return await cronbee.ensure({
    taskName: `rem-${merchantId}`,
    taskRun: `pnpm dlx tsx schedules/remittance-simulatiom.ts --merchant-id ${merchantId}`,
    cron: String(remittanceFrequency),
  });
}

async function remittanceReconciliation (
  remittanceReconciliationFrequency: string
) {
  return await cronbee.ensure({
    taskName: `rem-rec`,
    taskRun: `pnpm dlx tsx schedules/remittance-reconciliation.ts`,
    cron: String(remittanceReconciliationFrequency),
  });
}

async function settlementSchedule(settlementScheduleFrequency:string) {
  return await cronbee.ensure({
    taskName: `sch`,
    taskRun: `pnpm dlx tsx schedules/settlement-schedule.ts`,
    cron: String(settlementScheduleFrequency),
  });
}
async function settlemementSimulation(settlementFrequency:string){
  return await cronbee.ensure({
    taskName: `stl`,
    taskRun: `pnpm dlx tsx schedules/settlement-simulation.ts`,
    cron: String(settlementFrequency),
  });
}
async function settlementReconciliation(settlementReconciliationFrequency:string) {
  return await cronbee.ensure({
    taskName: `set-rec`,
    taskRun: `pnpm dlx tsx schedules/settlement-reconciliation.ts`,
    cron: String(settlementReconciliationFrequency),
  });
}
async function main() {
  for (const partnership of partnerships) {
    await acknowledgementReconciliation(partnership.id, partnership.merchant.acknowledgementFrequency || '');
    await remittanceAdvice(partnership.merchantId, partnership.merchant.remittanceAdviceFrequency || '');
    await remittanceSimulation(partnership.merchantId, partnership.merchant.remittanceSimulation?.remittanceFrequency || '')
  }
  await settlementSchedule(trusteeAccount?.settlementScheduleFrequency || '');
  await settlemementSimulation(trusteeAccount?.settlementSimulation?.settlementFrequency || '');
  await settlementReconciliation(trusteeAccount?.settlementReconciliationFrequency || '')
}
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    // close Prisma Client at the end
    await prisma.$disconnect();
  });