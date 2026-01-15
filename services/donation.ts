'use server';
import { prisma } from '@/libraries/prisma';
import { open } from './acknowledgment';
import { verifyPartnershipForDonationTagging } from '../domain/verification/partnership';
import { formatAmount, formatTimestamp, getReleasedBy, getRemitBy } from '@/libraries/utilities';
import { Currency } from '@/database/resources/client';
import { notFound } from 'next/navigation';
import type { DonationRequestDTO } from '@/repositories/types';

export async function add({
  partnershipId,
  pointId,
  currency = Currency.MYR,
  amount,
  timezone = 'Asia/Kuala_lumpur',
  timestamp = new Date(),
}: DonationRequestDTO) {
  const tags = await verifyPartnershipForDonationTagging(partnershipId, pointId);
  if (tags === null) return notFound();
  const tag = [
    tags.service,
    tags.charity,
    tags.campaign,
    tags.merchant,
    tags.site,
    tags.point,
    currency,
    formatAmount(amount),
    formatTimestamp(timestamp, timezone),
    `V${tags.version}`,
  ].join('-');
  // get current ack
  const { tag: acknowledgementTag } = await open({
    partnershipId,
    serviceTag,
    serviceTagVersion,
    merchantTag,
    campaignTag,
    charityTag,
  });
  const dueRemit = getRemitBy(timestamp);
  const dueRelease = getReleasedBy(timestamp);

  // record donation
  await prisma.donation.create({
    data: {
      partnershipId,
      pointId,
      amount,
      timestamp,
      tag,
      acknowledgementTag,
      dueRelease,
      dueRemit,
    },
  });

  // return donation tag
  return tag;
}
