import {
  AcknowledgementCloseReason,
  AcknowledgementOpenReason,
  RemittanceStatus,
} from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { ID, stableID } from '@/domain/tags';
import { verifyPartnershipForAcknowledgement } from '@/domain/verification/partnership';
import {
  closeAcknowledgement,
  closeSupersededAcknowledgements,
  findOpenAcknowledgementsByPartnershipId,
  openAcknowledgement,
} from '@/repositories/acknowledgement';
import type {
  EnsureOpenAcknowledgementDTO,
  OpenAcknowledgementDetails,
} from '@/repositories/types';
import { ensureOpenRemittance } from '@/services/collection/remittance';
import { drawGenerationTargetCount } from '@/services/collection/generation';
import { getNextOccurrence } from '@/system/scheduling/cron';

export async function ensureOpenAcknowledgement(
  tx: TransactionClient,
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
  const now = timestamp ?? new Date();
  const closedBy = getNextOccurrence(merchant.acknowledgementFrequency, now);
  const generationTargetCount = await drawGenerationTargetCount(tx, partnershipId);
  const latestRemittance = await ensureOpenRemittance(tx, {
    merchantId: merchant.id,
    scheduled,
    timestamp: now,
    scheduledJobId,
  });
  const newAcknowledgmentDetails: OpenAcknowledgementDetails = {
    partnershipId,
    remittanceTag: latestRemittance.tag,
    closedBy,
    createdAt: now,
    generationTargetCount,
    tag: `ACK-${serviceTag}-${merchant.tag}-${campaign.tag}-${campaign.charity.tag}-${scheduledJobId === undefined ? ID(merchant.acknowledgementCount + 1, 12) : stableID(scheduledJobId)}-V${tagVersion}`,
    scheduledJobId,
  };
  const openAcknowledgements = await findOpenAcknowledgementsByPartnershipId(tx, partnershipId);
  const latestAcknowledgement = openAcknowledgements[0];
  const supersededAcknowledgements = openAcknowledgements.slice(1);
  if (latestAcknowledgement === undefined) {
    return await openAcknowledgement(tx, {
      ...newAcknowledgmentDetails,
      openReason: scheduled
        ? AcknowledgementOpenReason.BOOTSTRAP
        : AcknowledgementOpenReason.SYSTEM_RECOVERY,
    });
  }
  if (supersededAcknowledgements.length > 0) {
    await closeSupersededAcknowledgements(
      tx,
      supersededAcknowledgements.map(({ id }) => id),
      undefined,
      now,
    );
  }
  // Its remittance can close in the moment between finding that remittance and opening this.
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
      ...newAcknowledgmentDetails,
      openReason: scheduled
        ? AcknowledgementOpenReason.SCHEDULED_ROTATION
        : AcknowledgementOpenReason.SYSTEM_RECOVERY,
    });
  }
  return latestAcknowledgement;
}
