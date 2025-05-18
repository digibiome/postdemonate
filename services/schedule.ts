import CronJobManager from 'cron-job-manager';
import { prisma } from '@/libraries/globals';

import { reconcile as ackReconcile } from '@/services/acknowledgment';
import { advise, reconcile as remReconcile, simulate as remSimulate } from '@/services/remittance';
import {
  schedule,
  simulate as stlSimulate,
  reconcile as stlReconcile,
} from '@/services/settlement';
import { batchDonateHourly, batchDonateMcGyver } from '@/libraries/generators';

const scheduler = new CronJobManager();

export async function startScheduling() {
  const partnerships = await getAllPartnershipsToSchedule();
  const trusteeAccount = await getTrusteeAccountToSettle();
  for (const partnership of partnerships) {
    scheduler.add(
      `ack-${partnership.id}`,
      partnership.merchant.acknowledgementFrequency || '0 * * * *',
      async () => await ackReconcile(partnership.id),
    );
    scheduler.add(
      `adv-${partnership.merchantId}`,
      partnership.merchant.remittanceAdviceFrequency || '0 11 * * *',
      async () => await advise(partnership.merchantId),
    );
    scheduler.add(
      `rem-${partnership.merchantId}`,
      partnership.merchant.remittanceSimulation?.remittanceFrequency || '30 11 * * *',
      async () => await remSimulate(partnership.merchantId),
    );
  }
  scheduler.add(
    `rem-rec`,
    trusteeAccount?.remittanceReconciliationFrequency || '0 0,12 * * *',
    async () => await remReconcile(),
  );

  scheduler.add(
    `sch`,
    trusteeAccount.settlementScheduleFrequency || '0 1 * * *',
    async () => await schedule(),
  );
  scheduler.add(
    `stl`,
    trusteeAccount.settlementSimulation?.settlementFrequency || '0 2 * * *',
    async () => await stlSimulate(),
  );
  scheduler.add(
    `stl-rec`,
    trusteeAccount.settlementReconciliationFrequency || '0 3 * * *',
    async () => await stlReconcile(),
  );
  scheduler.add(`batch-donate-mcgyver`, '42 * * * *', async () => await batchDonateMcGyver());
  scheduler.add(`batch-donate-hourly`, '33 0-14 * * *', async () => await batchDonateHourly());
  scheduler.add(`batch-donate-bidaily`, '12 3,7 * * *', async () => await batchDonateHourly());
  scheduler.startAll();
}
async function getAllPartnershipsToSchedule() {
  return await prisma.partnership.findMany({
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
}
async function getTrusteeAccountToSettle() {
  return await prisma.bankAccount.findFirstOrThrow({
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
}
