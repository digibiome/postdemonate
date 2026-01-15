import { AcknowledgementCloseReason, AcknowledgementOpenReason } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { verifyPartnershipForAcknowledgement } from '@/domain/verification/partnership';
import { getFutureDate, ID } from '@/libraries/utilities';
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

export async function ensureOpenAcknowledgement(
  tx: TransactionClient,
  {
    partnershipId,
    serviceTag = 'KUL',
    tagVersion = 0,
    scheduled = true,
  }: EnsureOpenAcknowledgementDTO,
) {
  const { merchant, campaign } = await verifyPartnershipForAcknowledgement(tx, partnershipId);
  const now = new Date();
  const closedBy = getFutureDate(merchant.acknowledgementFrequency, now);
  const latestRemittance = await ensureOpenRemittance(tx, { merchantId: merchant.id, scheduled });
  const newAcknowledgmentDetails: OpenAcknowledgementDetails = {
    partnershipId,
    remittanceTag: latestRemittance.tag,
    closedBy,
    createdAt: now,
    tag: `ACK-${serviceTag}-${merchant.tag}-${campaign.tag}-${campaign.charity.tag}-${ID(merchant.acknowledgementCount + 1, 12)}-V${tagVersion}`,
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
    );
  }
  if (latestAcknowledgement.closedBy <= now && latestAcknowledgement.closedAt === null) {
    await closeAcknowledgement(
      tx,
      latestAcknowledgement.id,
      scheduled
        ? AcknowledgementCloseReason.SCHEDULED_ROTATION
        : AcknowledgementCloseReason.SYSTEM_RECOVERY,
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
