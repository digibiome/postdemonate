import type { Currency, DonationSource } from '@/database/resources/enums';
import { composeDonationTag } from '@/domain/donation-tag';
import type { verifyPartnershipForDonationTagging } from '@/services/collection/verification';
import type { RecordDonationDTO } from '@/repositories/types';
import { privateCode } from '@/services/collection/private-code';
import { getNextOccurrence } from '@/libraries/cron';

type TaggablePartnership = Awaited<ReturnType<typeof verifyPartnershipForDonationTagging>>;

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
    tag: composeDonationTag(
      {
        partners: [tags.service, tags.charity, tags.campaign, tags.merchant, tags.site, tags.point],
        currency,
        amount,
        createdAt,
        timezone: donation.timezone,
        version: tags.version,
      },
      privateCode,
    ),
    dueRemit: getNextOccurrence(dues.remittance, createdAt),
    dueRelease: getNextOccurrence(dues.settlement, createdAt),
  };
}
