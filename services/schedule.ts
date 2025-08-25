import CronJobManager from 'cron-job-manager';
import { prisma } from '@/libraries/globals';

import { reconcile as ackReconcile } from '@/services/acknowledgment';
import {
  advise as remAdvise,
  reconcile as remReconcile,
  simulate as remSimulate,
} from '@/services/remittance';
import {
  advise as stlAdvise,
  simulate as stlSimulate,
  reconcile as stlReconcile,
} from '@/services/settlement';
import {
  batchDonateHourly,
  batchDonateMcGyver,
  batchDonateHalfDaily,
} from '@/libraries/generators';

const scheduler = new CronJobManager();

export async function startScheduling() {
  const partnerships = await getAllPartnershipsToSchedule();
  const trusteeAccount = await getTrusteeAccountToSettle();
  for (const partnership of partnerships) {
    scheduler.add(
      `ack-${partnership.id}`,
      partnership.merchant.acknowledgementFrequency,
      async () =>
        await ackReconcile(
          {
            partnershipId: partnership.id,
            serviceTag: partnership.service.tag,
            serviceTagVersion: partnership.service.tagVersion,
            merchantTag: partnership.merchant.tag,
            campaignTag: partnership.campaign.tag,
            charityTag: partnership.campaign.charity.tag,
          },
          partnership.merchant.id,
        ),
    );
    scheduler.add(
      `adv-${partnership.merchant.id}`,
      partnership.merchant.remittanceAdviceFrequency,
      async () =>
        await remAdvise({
          merchantId: partnership.merchant.id,
          remittanceDue: partnership.merchant.remittanceDue,
          serviceTag: partnership.service.tag || '',
          serviceTagVersion: partnership.service.tagVersion,
          merchantTag: partnership.merchant.tag || '',
        }),
    );
    scheduler.add(
      `rem-${partnership.merchant.id}`,
      partnership.merchant.remittanceSimulation?.remittanceFrequency || '30 11 * * *',
      async () => await remSimulate(partnership.merchant.id),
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
    async () => await stlAdvise(),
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
  scheduler.add(`batch-donate-bidaily`, '12 3,7 * * *', async () => await batchDonateHalfDaily());
  scheduler.startAll();
}
async function getAllPartnershipsToSchedule() {
  return await prisma.partnership.findMany({
    select: {
      id: true,
      service: {
        select: {
          tag: true,
          tagVersion: true,
        },
      },
      campaign: {
        select: {
          tag: true,
          charity: {
            select: {
              tag: true,
            },
          },
        },
      },
      merchant: {
        select: {
          id: true,
          tag: true,
          acknowledgementFrequency: true,
          remittanceAdviceFrequency: true,
          remittanceDue: true,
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
