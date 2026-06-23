import { prisma } from '@/libraries/prisma';
import { formatTimestamp } from '@/domain/tags';
import { displayAmount } from '@/libraries/money';
import { getReleasedBy, getRemitBy } from '@/services/collection/due-dates';
import { register } from '@/tests/partnership.test';
import { open } from '@/services/acknowledgment';
import { tag } from '@/tests/partnership.test';
import { Currency } from '@/database/resources/enums';
import { DonationRequestDTO } from '@/repositories/types';

export async function donate({
  partnershipId,
  pointId,
  currency = Currency.MYR,
  amount = 100,
  timezone = 'Asia/Kuala_lumpur',
  timestamp = new Date(),
  count = 69,
}: Omit<DonationRequestDTO, 'amount'> & { amount?: number; count?: number }) {
  // get the current open ack
  const ack = await open({
    partnershipId: partnershipId,
    serviceTag: tag.service,
    serviceTagVersion: tag.version,
    merchantTag: tag.merchant,
    campaignTag: tag.campaign,
    charityTag: tag.charity,
  });
  console.log('donation ack:');
  console.dir(ack);

  // create donations
  const donations: (DonationRequestDTO & {
    tag: string;
    acknowledgementTag: string;
    dueRelease: Date;
  })[] = Array.from({ length: count }, (_, i) => ({
    partnershipId,
    pointId,
    amount,
    timestamp: new Date(timestamp.getTime() + i),
    tag: [
      tag.service,
      tag.charity,
      tag.campaign,
      tag.merchant,
      tag.site,
      tag.point,
      currency,
      displayAmount(amount),
      formatTimestamp(new Date(timestamp.getTime() + i), timezone),
      `V${tag.version}`,
    ].join('-'),
    acknowledgementTag: ack.tag,
    dueRemit: getRemitBy(new Date(timestamp.getTime() + i)),
    dueRelease: getReleasedBy(new Date(timestamp.getTime() + i)),
  }));

  // persist donations
  return await prisma.donation.createMany({ data: donations });
}

async function main() {
  // pre donation
  const partners = await register();
  // donation process
  const donations = await donate({
    partnershipId: partners.partnership.id,
    pointId: partners.point.id,
  });
  console.log('donation count:', donations.count);
}
main().catch((error) => console.log('donation test error:', error));
