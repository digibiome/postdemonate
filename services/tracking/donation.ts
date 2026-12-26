import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';

export async function readTrackingDonationWithClient(
  client: TransactionClient,
  tag: string,
  userId: string,
) {
  return await client.donation.findUnique({
    where: { tag },
    select: {
      tag: true,
      currency: true,
      amount: true,
      createdAt: true,
      issuedAt: true,
      dueRemit: true,
      remittedAt: true,
      dueRelease: true,
      releasedAt: true,
      status: true,
      point: {
        select: {
          site: { select: { name: true } },
        },
      },
      partnership: {
        select: {
          serviceId: true,
          merchant: {
            select: {
              name: true,
              slug: true,
              summary: true,
              url: true,
              remittanceAdviceFrequency: true,
              remittanceDue: true,
            },
          },
          campaign: {
            select: {
              name: true,
              slug: true,
              summary: true,
              about: true,
              message: true,
              url: true,
              cta: true,
              charity: {
                select: {
                  name: true,
                  slug: true,
                  summary: true,
                  url: true,
                },
              },
            },
          },
        },
      },
      acknowledgement: {
        select: {
          tag: true,
          createdAt: true,
          closedAt: true,
          remittance: {
            select: {
              tag: true,
              createdAt: true,
              issuedAt: true,
              dueBy: true,
              receivedAt: true,
              creditReconciliations: {
                orderBy: { id: 'asc' },
                select: {
                  reconciliation: { select: { tag: true, createdAt: true } },
                },
              },
              remittanceSupplementaries: {
                orderBy: { createdAt: 'asc' },
                select: { tag: true, createdAt: true, balance: true },
              },
            },
          },
        },
      },
      settlement: {
        select: {
          tag: true,
          createdAt: true,
          dueBy: true,
          releasedAt: true,
          status: true,
          paymentSchedule: { select: { tag: true, createdAt: true } },
          debitReconciliations: {
            orderBy: { id: 'asc' },
            select: {
              reconciliation: { select: { tag: true, createdAt: true } },
            },
          },
        },
      },
      tracking: {
        where: { userId },
        take: 1,
        select: { id: true, status: true, timezone: true, createdAt: true },
      },
    },
  });
}

export async function readTrackingDonation(tag: string, userId: string) {
  return await readTrackingDonationWithClient(prisma, tag, userId);
}

export async function readDonationAmount(tag: string) {
  const donation = await prisma.donation.findUnique({ where: { tag }, select: { amount: true } });
  return donation?.amount ?? null;
}

export type TrackingDonation = NonNullable<
  Awaited<ReturnType<typeof readTrackingDonationWithClient>>
>;
