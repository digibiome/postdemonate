import { ActionResult } from '@/domain/types';
import { verifyPartnershipForDonationTagging } from '@/domain/verification/partnership';
import { prisma } from '@/libraries/prisma';
import { formatAmount, formatTimestamp, getFutureDate, retry } from '@/libraries/utilities';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { DonateResponse } from '@/services/collection/types';

export async function createDonation(
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  const { dues, tags, slug } = await verifyPartnershipForDonationTagging(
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
    formatAmount(data.amount),
    formatTimestamp(createdAt, data.timezone),
    `V${tags.version}`,
  ].join('-');
  const donation = await prisma.$transaction(async (tx) => {
    const acknowledgement = await retry(
      () =>
        ensureOpenAcknowledgement(tx, {
          partnershipId: data.partnershipId,
          scheduled: false,
        }),
      3,
    );
    const { timezone, timestamp, ...donationDTO } = data;
    const donation = await recordDonation(tx, {
      ...donationDTO,
      tag,
      createdAt,
      dueRemit: getFutureDate(dues.remittance, createdAt),
      dueRelease: getFutureDate(dues.settlement, createdAt),
      acknowledgementTag: acknowledgement.tag,
    });
    return donation;
  });
  return {
    ok: true,
    data: { tag: donation.tag, slug },
    message: `Donation created: ${(await donation).tag}`,
  };
}
