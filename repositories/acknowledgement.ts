import { AcknowledgementCloseReason, AcknowledgementStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';
import {
  aggregateDonationsByAcknowledgement,
  groupDonationsByAcknowledgementsOfRemittance,
  groupDonationsByAcknowledgements,
} from '@/repositories/donation';
import type { OpenAcknowledgementDTO } from '@/repositories/types';

export async function findOpenAcknowledgementsByPartnershipId(
  tx: TransactionClient,
  partnershipId: number,
) {
  return await tx.acknowledgement.findMany({
    where: { partnershipId, status: AcknowledgementStatus.OPEN },
    orderBy: { createdAt: 'desc' },
  });
}
export async function openAcknowledgement(
  tx: TransactionClient,
  acknowledgement: OpenAcknowledgementDTO,
) {
  return await tx.acknowledgement.upsert({
    where: { tag: acknowledgement.tag },
    create: acknowledgement,
    update: {},
  });
}
export async function closeAcknowledgement(
  tx: TransactionClient,
  id: number,
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SCHEDULED_ROTATION,
  closedAt = new Date(),
) {
  const { amount, count } = await aggregateDonationsByAcknowledgement(tx, id);
  return await tx.acknowledgement.update({
    where: { id },
    data: {
      status: AcknowledgementStatus.CLOSED,
      closedAt,
      closeReason,
      amount,
      count,
    },
  });
}
export async function closeAcknowledgementsByRemittanceTag(
  tx: TransactionClient,
  remittanceTag: string,
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SCHEDULED_ROTATION,
  closedAt = new Date(),
) {
  const acknowledgementTotals = await groupDonationsByAcknowledgementsOfRemittance(
    tx,
    remittanceTag,
  );
  await Promise.all(
    acknowledgementTotals.map(async ({ acknowledgementTag, _sum, _count }) => {
      await tx.acknowledgement.update({
        where: { tag: acknowledgementTag },
        data: {
          closedAt,
          status: AcknowledgementStatus.CLOSED,
          amount: _sum.amount || 0,
          count: _count,
          closeReason,
        },
      });
    }),
  );
  // The ones without donations have no totals to store. Left open, they would take in later
  // donations, which the remittance no longer counts.
  await tx.acknowledgement.updateMany({
    where: { remittanceTag, status: AcknowledgementStatus.OPEN },
    data: { closedAt, status: AcknowledgementStatus.CLOSED, closeReason },
  });
}
export async function closeSupersededAcknowledgements(
  tx: TransactionClient,
  ids: number[],
  closeReason: AcknowledgementCloseReason = AcknowledgementCloseReason.SUPERSEDED,
  closedAt = new Date(),
) {
  const acknowledgementTotals = await groupDonationsByAcknowledgements(tx, ids);
  await Promise.all(
    acknowledgementTotals.map(async ({ acknowledgementTag, _sum, _count }) => {
      await tx.acknowledgement.update({
        where: { tag: acknowledgementTag },
        data: {
          closedAt,
          status: AcknowledgementStatus.CLOSED,
          amount: _sum.amount || 0,
          count: _count,
          closeReason,
        },
      });
    }),
  );
}
export async function getAllPartnershipsToSchedule() {
  // assume all partnerships are active
  return await prisma.partnership.findMany({
    select: {
      id: true,
      service: {
        select: {
          tag: true,
          tagVersion: true,
        },
      },
      campaign: {
        select: {
          tag: true,
          charity: {
            select: {
              tag: true,
            },
          },
        },
      },
      merchant: {
        select: {
          id: true,
          tag: true,
          acknowledgementFrequency: true,
          remittanceAdviceFrequency: true,
          remittanceDue: true,
          remittanceSimulation: {
            select: {
              remittanceFrequency: true,
            },
          },
        },
      },
    },
  });
}
