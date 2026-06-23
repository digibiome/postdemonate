import { ActionResult } from '@/domain/types';
import { formatTimestamp } from '@/domain/tags';
import { verifyPartnershipForDonationTaggingWithClient } from '@/domain/verification/partnership';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { displayAmount } from '@/libraries/money';
import { prisma } from '@/libraries/prisma';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { DonateResponse } from '@/services/collection/types';
import { retry } from '@/system/retry';
import { getNextOccurrence } from '@/system/scheduling/cron';

export async function createDonationWithClient(
  tx: TransactionClient,
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  const { dues, tags, slug } = await verifyPartnershipForDonationTaggingWithClient(
    tx,
    data.partnershipId,
    data.pointId,
  );
  const createdAt = data.timestamp || new Date();
  const tag = [
    tags.service,
    tags.charity,
    tags.campaign,
    tags.merchant,
    tags.site,
    tags.point,
    data.currency,
    displayAmount(data.amount),
    formatTimestamp(createdAt, data.timezone),
    `V${tags.version}`,
  ].join('-');
  const acknowledgement = await retry(
    () =>
      ensureOpenAcknowledgement(tx, {
        partnershipId: data.partnershipId,
        scheduled: false,
      }),
    3,
  );
  const donation = await recordDonation(tx, {
    partnershipId: data.partnershipId,
    pointId: data.pointId,
    currency: data.currency,
    amount: data.amount,
    tag,
    createdAt,
    dueRemit: getNextOccurrence(dues.remittance, createdAt),
    dueRelease: getNextOccurrence(dues.settlement, createdAt),
    acknowledgementTag: acknowledgement.tag,
  });
  return {
    ok: true,
    data: { tag: donation.tag, slug },
    message: `Donation created: ${donation.tag}`,
  };
}

export async function createDonation(
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  return await createDonationWithClient(prisma, data);
}
