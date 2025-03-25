import { prisma } from '@/libraries/globals';
import { AcknowledgementStatus } from '@prisma/client';
import { groupByAcknowledgement } from './donation';

async function close({
  acknowledgementId,
  amount,
  count,
}: {
  acknowledgementId: number;
  amount: number;
  count: number;
}) {
  await prisma.acknowledgement.update({
    where: {
      id: acknowledgementId,
    },
    data: {
      amount: amount,
      count: count,
      status: AcknowledgementStatus.CLOSED,
    },
  });
}
export async function open(partnershipId: number) {
  return (
    (await prisma.acknowledgement.findFirst({
      where: {
        partnershipId: partnershipId,
        status: AcknowledgementStatus.OPEN,
      },
      select: {
        id: true,
      },
    })) ||
    (await prisma.acknowledgement.create({
      data: { partnershipId: partnershipId },
      select: { id: true },
    }))
  );
}
export async function reconcile(partnershipId: number) {
  const donationGroups = await groupByAcknowledgement(partnershipId);
  await Promise.all(
    donationGroups.map(async ({ acknowledgementId, _sum: { amount }, _count: count }) => {
      await close({
        acknowledgementId,
        amount: amount || 0,
        count: count || 0,
      });
    }),
  );
  return await open(partnershipId);
}
