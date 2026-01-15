import CronJobManager from 'cron-job-manager';
import { prisma } from '@/libraries/prisma';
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
} from '@/simulation/generators';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { PartnershipToSchedule } from '@/repositories/types';
import { verifySchedulablePartnership } from '@/domain/verification/partnership';
import { recordDomainFailure } from '@/system/telemetry';
import { DomainError } from '@/domain/errors';
import { issueMerchantRemittance } from '@/services/collection/remittance';

const scheduler = new CronJobManager();

export async function startScheduling() {
  const partnerships = await getAllPartnershipsToSchedule();
  for (const partnership of partnerships) {
    try {
      const { id, service, merchant, campaign } = verifySchedulablePartnership(partnership);
      scheduler.add(
        `ack-${id}`,
        merchant.acknowledgementFrequency,
        async () =>
          await prisma.$transaction(async (tx) => {
            await ensureOpenAcknowledgement(tx, {
              partnershipId: id,
              serviceTag: service.tag,
              tagVersion: service.tagVersion,
              scheduled: true,
            });
          }),
      );
      scheduler.add(
        `adv-${partnership.merchant.id}`,
        partnership.merchant.remittanceAdviceFrequency,
        async () =>
          await issueMerchantRemittance({
            merchantId: partnership.merchant.id,
            serviceTag: service.tag,
            tagVersion: service.tagVersion,
            scheduled: true,
          }),
      );
    } catch (e) {
      if (e instanceof DomainError) recordDomainFailure(e, { operation: 'Scheduling error' });
    }
  }
  const trusteeAccount = await getTrusteeAccountToSettle();
  for (const partnership of partnerships) {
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
