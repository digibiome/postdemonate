import type { Currency, DonationSource } from '@/database/resources/enums';
import { formatTimestamp } from '@/domain/tags';
import type { verifyPartnershipForDonationTaggingWithClient } from '@/services/collection/verification';
import { displayAmount } from '@/libraries/money';
import type { RecordDonationDTO } from '@/repositories/types';
import { getNextOccurrence } from '@/system/scheduling/cron';

type TaggablePartnership = Awaited<
  ReturnType<typeof verifyPartnershipForDonationTaggingWithClient>
>;

/** Composes the tag and due dates that every donation carries, live or generated. */
export function composeDonation(
  { dues, tags }: TaggablePartnership,
  donation: {
    partnershipId: number;
    pointId: number;
    currency?: Currency;
    amount: number;
    createdAt: Date;
    timezone?: string;
    acknowledgementTag: string;
    source?: DonationSource;
  },
): RecordDonationDTO {
  const { partnershipId, pointId, currency, amount, createdAt, acknowledgementTag, source } =
    donation;
  return {
    partnershipId,
    pointId,
    currency,
    amount,
    createdAt,
    acknowledgementTag,
    source,
    tag: [
      tags.service,
      tags.charity,
      tags.campaign,
      tags.merchant,
      tags.site,
      tags.point,
      currency,
      displayAmount(amount),
      formatTimestamp(createdAt, donation.timezone),
      `V${tags.version}`,
    ].join('-'),
    dueRemit: getNextOccurrence(dues.remittance, createdAt),
    dueRelease: getNextOccurrence(dues.settlement, createdAt),
  };
}
