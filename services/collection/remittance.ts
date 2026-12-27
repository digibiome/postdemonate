import {
  RemittanceCloseReason,
  RemittanceOpenReason,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { ID, stableID } from '@/domain/tags';
import { verifyMerchantForRemittanceAdvice } from '@/domain/verification/merchant';
import { closeAcknowledgementsByRemittanceTag } from '@/repositories/acknowledgement';
import {
  closeRemittance,
  supersedeRemittances,
  findOpenRemittancesByMerchantId,
  openRemittance,
  findRemittancesToIssue,
  issueRemittance,
} from '@/repositories/remittance';
import {
  acknowledgementCloseReason,
  type ScheduledRemittanceDTO,
  type OpenRemittanceDetails,
} from '@/repositories/types';
import { getNextOccurrence } from '@/system/scheduling/cron';

export async function ensureOpenRemittance(
  tx: TransactionClient,
  {
    merchantId,
    serviceTag = 'KUL',
    tagVersion = 0,
    scheduled = true,
    timestamp,
    scheduledJobId,
  }: ScheduledRemittanceDTO,
) {
  const merchant = await verifyMerchantForRemittanceAdvice(tx, merchantId);
  const now = timestamp ?? new Date();
  const closedBy = getNextOccurrence(merchant.remittanceAdviceFrequency, now);
  const newRemittanceDetails: OpenRemittanceDetails = {
    merchantId,
    closedBy,
    dueBy: getNextOccurrence(merchant.remittanceDue, closedBy),
    createdAt: now,
    tag: `REM-${serviceTag}-${merchant.tag}-${scheduledJobId === undefined ? ID(merchant.remittanceAdviceCount + 1, 7) : stableID(scheduledJobId)}-V${tagVersion}`,
    scheduledJobId,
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
      now,
    );
    latestRemittance = await openRemittance(tx, {
      ...newRemittanceDetails,
      openReason: scheduled
        ? RemittanceOpenReason.SCHEDULED_ROTATION
        : RemittanceOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (supersededRemittances.length > 0) {
    // Before superseding, which moves the acknowledgements to the latest remittance.
    await Promise.all(
      supersededRemittances.map(({ tag }) =>
        closeAcknowledgementsByRemittanceTag(
          tx,
          tag,
          acknowledgementCloseReason.get(RemittanceCloseReason.SUPERSEDED),
          now,
        ),
      ),
    );
    await supersedeRemittances(
      tx,
      supersededRemittances.map(({ tag }) => tag),
      latestRemittance.tag,
      now,
    );
  }
  return latestRemittance;
}
/** Issues what the merchant owes, or returns undefined when there is nothing to pay. */
export async function issueMerchantRemittance(
  tx: TransactionClient,
  {
    merchantId,
    serviceTag = 'KUL',
    tagVersion = 0,
    scheduled = true,
    timestamp,
    scheduledJobId,
  }: ScheduledRemittanceDTO,
) {
  async function markResult<T extends { tag: string } | undefined>(remittance: T): Promise<T> {
    if (remittance === undefined || scheduledJobId === undefined) return remittance;
    await tx.remittance.updateMany({
      where: { tag: remittance.tag, scheduledJobId: null },
      data: { scheduledJobId },
    });
    return remittance;
  }

  const now = timestamp ?? new Date();
  if (scheduled) {
    await ensureOpenRemittance(tx, {
      merchantId,
      serviceTag,
      tagVersion,
      scheduled: true,
      timestamp: now,
    });
  }
  const merchant = await verifyMerchantForRemittanceAdvice(tx, merchantId);
  const recoveryRemittance = await tx.remittance.findFirst({
    where: {
      merchantId,
      createdAt: now,
      openReason: RemittanceOpenReason.SYSTEM_RECOVERY,
      status: {
        in: [RemittanceStatus.OPEN, RemittanceStatus.CLOSED, RemittanceStatus.ISSUED],
      },
    },
  });
  const closedRemittances = await findRemittancesToIssue(tx, merchantId);
  if (recoveryRemittance !== null) {
    if (recoveryRemittance.status === RemittanceStatus.ISSUED) {
      return await markResult(recoveryRemittance);
    }
    if (recoveryRemittance.status === RemittanceStatus.OPEN) {
      if (closedRemittances.length > 0) {
        await supersedeRemittances(
          tx,
          closedRemittances.map(({ tag }) => tag),
          recoveryRemittance.tag,
          now,
        );
      }
      const { amount } = await closeRemittance(
        tx,
        recoveryRemittance.tag,
        RemittanceCloseReason.SYSTEM_RECOVERY,
        now,
      );
      if (amount === 0) return;
    } else if (recoveryRemittance.amount === 0) {
      return;
    }
    return await markResult(await issueRemittance(tx, recoveryRemittance.tag, now));
  }
  if (closedRemittances.length === 0) return;
  if (closedRemittances.length === 1) {
    return await markResult(await issueRemittance(tx, closedRemittances[0].tag, now));
  }
  const supersedingRemittance = await openRemittance(tx, {
    merchantId,
    tag: `REM-${serviceTag}-${merchant.tag}-${scheduledJobId === undefined ? ID(merchant.remittanceAdviceCount + 1, 7) : stableID(scheduledJobId)}-V${tagVersion}`,
    createdAt: now,
    closedBy: now, // it should be closed immediately
    dueBy: getNextOccurrence(merchant.remittanceDue, now),
    openReason: RemittanceOpenReason.SYSTEM_RECOVERY,
    scheduledJobId,
  });
  await supersedeRemittances(
    tx,
    closedRemittances.map((r) => r.tag),
    supersedingRemittance.tag,
    now,
  );
  await closeRemittance(tx, supersedingRemittance.tag, RemittanceCloseReason.SYSTEM_RECOVERY, now);
  return await markResult(await issueRemittance(tx, supersedingRemittance.tag, now));
}
