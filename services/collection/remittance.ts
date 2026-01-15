import { RemittanceCloseReason, RemittanceOpenReason } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { verifyMerchantForRemittanceAdvice } from '@/domain/verification/merchant';
import { prisma } from '@/libraries/prisma';
import { getFutureDate, ID } from '@/libraries/utilities';
import { closeAcknowledgementsByRemittanceTag } from '@/repositories/acknowledgement';
import {
  closeRemittance,
  supersedeRemittances,
  findOpenRemittancesByMerchantId,
  openRemittance,
  findClosedRemittancesByMerchantId,
  issueRemittance,
} from '@/repositories/remittance';
import {
  acknowledgementCloseReason,
  type ScheduledRemittanceDTO,
  type OpenRemittanceDetails,
} from '@/repositories/types';

export async function ensureOpenRemittance(
  tx: TransactionClient,
  { merchantId, serviceTag = 'KUL', tagVersion = 0, scheduled = true }: ScheduledRemittanceDTO,
) {
  const merchant = await verifyMerchantForRemittanceAdvice(tx, merchantId);
  const now = new Date();
  const closedBy = getFutureDate(merchant.remittanceAdviceFrequency, now);
  const newRemittanceDetails: OpenRemittanceDetails = {
    merchantId,
    closedBy,
    dueBy: getFutureDate(merchant.remittanceDue, closedBy),
    createdAt: now,
    tag: `REM-${serviceTag}-${merchant.tag}-${ID(merchant.remittanceAdviceCount + 1, 7)}-V${tagVersion}`,
  };
  const latestRemittances = await findOpenRemittancesByMerchantId(tx, merchantId);
  let latestRemittance = latestRemittances[0];
  const supersededRemittances = latestRemittances.slice(1);
  if (latestRemittance === undefined) {
    latestRemittance = await openRemittance(tx, {
      ...newRemittanceDetails,
      openReason: scheduled ? RemittanceOpenReason.BOOTSTRAP : RemittanceOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (latestRemittance.closedBy <= now && latestRemittance.closedAt === null) {
    await closeRemittance(
      tx,
      latestRemittance.tag,
      scheduled ? RemittanceCloseReason.SCHEDULED_ROTATION : RemittanceCloseReason.SYSTEM_RECOVERY,
    );
    latestRemittance = await openRemittance(tx, {
      ...newRemittanceDetails,
      openReason: scheduled
        ? RemittanceOpenReason.SCHEDULED_ROTATION
        : RemittanceOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (supersededRemittances.length > 0) {
    await supersedeRemittances(
      tx,
      supersededRemittances.map(({ tag }) => tag),
      latestRemittance.tag,
    );
    await Promise.all(
      supersededRemittances.map(({ tag }) =>
        closeAcknowledgementsByRemittanceTag(
          tx,
          tag,
          acknowledgementCloseReason.get(RemittanceCloseReason.SUPERSEDED),
        ),
      ),
    );
  }
  return latestRemittance;
}
export async function issueMerchantRemittance({
  merchantId,
  serviceTag = 'KUL',
  tagVersion = 0,
  scheduled = true,
}: ScheduledRemittanceDTO) {
  await prisma.$transaction(async (tx) => {
    const merchant = await verifyMerchantForRemittanceAdvice(tx, merchantId);
    const closedRemittances = await findClosedRemittancesByMerchantId(tx, merchantId);
    if (closedRemittances.length === 0) return;
    if (closedRemittances.length === 1) {
      await issueRemittance(tx, closedRemittances[0].tag);
      return;
    }
    const now = new Date();
    const supersedingRemittance = await openRemittance(tx, {
      merchantId,
      tag: `REM-${serviceTag}-${merchant.tag}-${ID(merchant.remittanceAdviceCount + 1, 7)}-V${tagVersion}`,
      createdAt: now,
      closedBy: now, // it should be closed immediately
      dueBy: getFutureDate(merchant.remittanceDue, now),
      openReason: RemittanceOpenReason.SYSTEM_RECOVERY,
    });
    await supersedeRemittances(
      tx,
      closedRemittances.map((r) => r.tag),
      supersedingRemittance.tag,
    );
    await closeRemittance(tx, supersedingRemittance.tag, RemittanceCloseReason.SYSTEM_RECOVERY);
    await issueRemittance(tx, supersedingRemittance.tag);
  });
}
