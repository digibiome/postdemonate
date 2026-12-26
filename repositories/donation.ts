import { DonationStatus } from '@/database/resources/enums';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import type { RecordDonationDTO } from '@/repositories/types';
export async function recordDonation(tx: TransactionClient, donation: RecordDonationDTO) {
  return await tx.donation.create({ data: { ...donation } });
}
/** Donations whose tag is already taken are skipped. Returns how many were recorded. */
export async function recordDonations(tx: TransactionClient, donations: RecordDonationDTO[]) {
  const { count } = await tx.donation.createMany({ data: donations, skipDuplicates: true });
  return count;
}
export async function aggregateRemittedDonationsByCharity(
  tx: TransactionClient,
  charityId: number,
) {
  const { _count, _sum } = await tx.donation.aggregate({
    where: {
      partnership: { campaign: { charityId } },
      status: DonationStatus.REMITTED,
    },
    _sum: { amount: true },
    _count: true,
  });
  return {
    count: _count,
    amount: _sum.amount || 0,
  };
}
export async function aggregateDonationsByRemittance(tx: TransactionClient, remittanceTag: string) {
  const { _count, _sum } = await tx.donation.aggregate({
    where: {
      acknowledgement: {
        OR: [
          { remittanceTag },
          {
            remittance: {
              tag: remittanceTag,
              remittanceSupersessionsTo: { some: { toRemittanceTag: remittanceTag } },
            },
          },
        ],
      },
    },
    _sum: { amount: true },
    _count: true,
  });
  return {
    count: _count,
    amount: _sum.amount || 0,
  };
}
export async function aggregateDonationsByAcknowledgement(tx: TransactionClient, id: number) {
  const { _sum, _count } = await tx.donation.aggregate({
    where: { acknowledgement: { id } },
    _sum: { amount: true },
    _count: true,
  });
  return {
    amount: _sum.amount ?? 0,
    count: _count,
  };
}
export async function groupDonationsByAcknowledgements(tx: TransactionClient, ids: number[]) {
  return await tx.donation.groupBy({
    by: ['acknowledgementTag'],
    where: { acknowledgement: { id: { in: ids } } },
    _sum: { amount: true },
    _count: true,
  });
}
export async function groupDonationsByAcknowledgementsOfRemittance(
  tx: TransactionClient,
  remittanceTag: string,
) {
  return await tx.donation.groupBy({
    by: ['acknowledgementTag'],
    where: { acknowledgement: { remittanceTag } },
    _sum: {
      amount: true,
    },
    _count: true,
  });
}
export async function updateDonationsByRemittance(
  tx: TransactionClient,
  remittanceTag: string,
  patch: {
    status: DonationStatus;
    issuedAt?: Date;
    remittedAt?: Date;
    releasedAt?: Date;
  },
) {
  await tx.donation.updateMany({
    where: {
      acknowledgement: {
        OR: [
          { remittanceTag },
          {
            remittance: {
              remittanceSupersessionsFrom: {
                some: { toRemittanceTag: remittanceTag },
              },
            },
          },
        ],
      },
    },
    data: patch,
  });
}
