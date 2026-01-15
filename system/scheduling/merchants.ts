import { prisma } from '@/libraries/prisma';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { issueMerchantRemittance } from '@/services/collection/remittance';
import { SystemError } from '@/system/errors';
import { simulateMerchantInboundRemittance } from '@/system/simulation/merchant';
import type CronJobManager from 'cron-job-manager';

async function getAllSchedulableMerchants() {
  const merchants = await prisma.merchant.findMany({
    select: {
      id: true,
      tag: true,
      acknowledgementFrequency: true,
      remittanceAdviceFrequency: true,
      remittanceSimulation: {
        select: {
          remittanceFrequency: true,
        },
      },
      partnerships: { select: { id: true, campaign: { select: { tag: true } } } },
    },
  });
  if (merchants.length === 0) throw new SystemError('No merchants found for scheduling');
  if (merchants.some((m) => m.remittanceSimulation === null))
    throw new SystemError('Some merchants cannot be simulated for remittance');
  return merchants;
}
export async function scheduleMerchants(scheduler: CronJobManager) {
  const merchants = await getAllSchedulableMerchants();
  for (const merchant of merchants) {
    scheduler.add(
      `rem-${merchant.tag}`,
      merchant.remittanceAdviceFrequency,
      async () => await issueMerchantRemittance({ merchantId: merchant.id, scheduled: true }),
    );
    scheduler.add(
      `inbound-${merchant.tag}`,
      merchant.remittanceSimulation!.remittanceFrequency,
      async () => await simulateMerchantInboundRemittance(merchant.id),
    );
    for (const partnership of merchant.partnerships) {
      scheduler.add(
        `ack-${merchant.tag}-${partnership.campaign.tag}`,
        merchant.remittanceAdviceFrequency,
        async () =>
          await prisma.$transaction(async (tx) => {
            await ensureOpenAcknowledgement(tx, {
              partnershipId: partnership.id,
              scheduled: true,
            });
          }),
      );
    }
  }
}
