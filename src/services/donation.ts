import { prisma} from '@/libraries/prisma';
import { verify } from '@/services/partnership';
import { formatAmount, formatTimestamp, taggify } from '@/libraries/utilities';
import { after } from 'next/server';
import { append } from '@/services/acknowledgment';

interface DonationRequest {
  version: number;
  partnershipId: number;
  pointId: number;
  amount: number;
  timestamp: Date;
}

export async function create(donationRequest: DonationRequest){
  after(() => {
    append(donation);
  });
  const partnership = await verify(donationRequest.partnershipId, donationRequest.pointId);
  const tag = taggify({
    version: donationRequest.version,
    ...partnership,
    amount: formatAmount(donationRequest.amount),
    timestamp: formatTimestamp(donationRequest.timestamp),
  });
  const donation = await prisma.donation.create({
    data: {
      ...donationRequest,
      tag: tag,
    },
  });
  return donation
}
export async function read(tag: string) {
  
}