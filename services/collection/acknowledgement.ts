import {
  AcknowledgementCloseReason,
  AcknowledgementOpenReason,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { PrismaClient } from '@/database/resources/client';
import { ID, stableID } from '@/domain/tags';
import { inTransaction, type Transaction } from '@/libraries/prisma';
import {
  closeAcknowledgement,
  closeAcknowledgements,
  findOpenAcknowledgementsByPartnershipId,
  openAcknowledgement,
} from '@/repositories/acknowledgement';
import { correctAcknowledgementCount } from '@/repositories/advice-count';
import { lockPartnershipMerchant } from '@/repositories/merchant';
import type {
  EnsureOpenAcknowledgementDTO,
  OpenAcknowledgementDetails,
} from '@/repositories/types';
import { openCurrentRemittance } from '@/services/collection/remittance';
import { drawGenerationTargetCount } from '@/services/collection/generation';
import { verifyPartnershipForAcknowledgement } from '@/services/collection/verification';
import { getNextOccurrence } from '@/system/scheduling/cron';

/**
 * Returns the acknowledgement that takes in donations now, and closes the ones before it. Opens
 * one, and the remittance it belongs to, where there is none. All of it is saved together.
 */
export async function ensureOpenAcknowledgement(
  client: PrismaClient,
  request: EnsureOpenAcknowledgementDTO,
) {
  return await inTransaction(client, async (tx) => {
    await lockPartnershipMerchant(tx, request.partnershipId);
    return await openCurrentAcknowledgement(tx, request);
  });
}

async function openCurrentAcknowledgement(
  tx: Transaction,
  {
    partnershipId,
    serviceTag = 'KUL',
    tagVersion = 0,
    scheduled = true,
    timestamp,
    scheduledJobId,
  }: EnsureOpenAcknowledgementDTO,
) {
  const { merchant, campaign } = await verifyPartnershipForAcknowledgement(tx, partnershipId);
  const acknowledgementCount = await correctAcknowledgementCount(
    tx,
    merchant.id,
    merchant.acknowledgementCount,
  );
  const now = timestamp ?? new Date();
  const closedBy = getNextOccurrence(merchant.acknowledgementFrequency, now);
  const generationTargetCount = await drawGenerationTargetCount(tx, partnershipId);
  const latestRemittance = await openCurrentRemittance(tx, {
    merchantId: merchant.id,
    scheduled,
    timestamp: now,
    scheduledJobId,
  });
  const newAcknowledgementDetails: OpenAcknowledgementDetails = {
    partnershipId,
    remittanceTag: latestRemittance.tag,
    closedBy,
    createdAt: now,
    generationTargetCount,
    tag: `ACK-${serviceTag}-${merchant.tag}-${campaign.tag}-${campaign.charity.tag}-${scheduledJobId === undefined ? ID(acknowledgementCount + 1, 12) : stableID(scheduledJobId)}-V${tagVersion}`,
    scheduledJobId,
  };
  const openAcknowledgements = await findOpenAcknowledgementsByPartnershipId(tx, partnershipId);
  const latestAcknowledgement = openAcknowledgements[0];
  const supersededAcknowledgements = openAcknowledgements.slice(1);
  if (latestAcknowledgement === undefined) {
    return await openAcknowledgement(tx, {
      ...newAcknowledgementDetails,
      openReason: scheduled
        ? AcknowledgementOpenReason.BOOTSTRAP
        : AcknowledgementOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (supersededAcknowledgements.length > 0) {
    await closeAcknowledgements(
      tx,
      supersededAcknowledgements.map(({ id }) => id),
      AcknowledgementCloseReason.SUPERSEDED,
      now,
    );
  }
  // Before opening became one transaction, its remittance could close just as it was opened.
  const stranded = latestAcknowledgement.remittance?.status !== RemittanceStatus.OPEN;
  if (
    stranded ||
    (latestAcknowledgement.closedBy <= now && latestAcknowledgement.closedAt === null)
  ) {
    await closeAcknowledgement(
      tx,
      latestAcknowledgement.id,
      scheduled
        ? AcknowledgementCloseReason.SCHEDULED_ROTATION
        : AcknowledgementCloseReason.SYSTEM_RECOVERY,
      now,
    );
    return await openAcknowledgement(tx, {
      ...newAcknowledgementDetails,
      openReason: scheduled
        ? AcknowledgementOpenReason.SCHEDULED_ROTATION
        : AcknowledgementOpenReason.SYSTEM_RECOVERY,
    });
  }
  return latestAcknowledgement;
}
