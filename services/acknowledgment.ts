'use server';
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
  const ack = await prisma.acknowledgement.update({
    where: {
      id: acknowledgementId,
    },
    data: {
      amount: amount,
      count: count,
      status: AcknowledgementStatus.CLOSED,
    },
    select: {
      amount: true,
      partnership: {
        select: {
          campaign: {
            select: {
              id: true,
              progress: true,
            },
          },
        },
      },
    },
  });
  const additional = ack.amount ?? 0;
  await prisma.campaign.update({
    where: {
      id: ack.partnership.campaign.id,
    },
    data: {
      progress: ack.partnership.campaign.progress + additional,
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
export async function report(acknowledgementId: number) {
  return await prisma.acknowledgement.findUnique({
    where: {
      id: acknowledgementId,
    },
    select: {
      id: true,
      timestamp: true,
      amount: true,
      status: true,
      updatedAt: true,
      partnership: {
        select: {
          merchant: {
            select: {
              id: true,
              name: true,
              slug: true,
              acknowledgementFrequency: true,
            },
          },
          campaign: {
            select: {
              name: true,
              charity: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      },
      donations: {
        select: {
          timestamp: true,
          tag: true,
          amount: true,
        },
      },
    },
  });
}
