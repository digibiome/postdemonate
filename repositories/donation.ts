import type { Database } from '@/libraries/prisma';
import type { RecordDonationDTO } from '@/repositories/types';
export async function recordDonation(client: Database, donation: RecordDonationDTO) {
  return await client.donation.create({ data: { ...donation } });
}
/** Donations whose tag is already taken are skipped. Returns how many were recorded. */
export async function recordDonations(client: Database, donations: RecordDonationDTO[]) {
  const { count } = await client.donation.createMany({ data: donations, skipDuplicates: true });
  return count;
}
export async function aggregateDonationsByRemittance(client: Database, remittanceTag: string) {
  const { _count, _sum } = await client.donation.aggregate({
    where: { acknowledgement: { remittanceTag } },
    _sum: { amount: true },
    _count: true,
  });
  return {
    count: _count,
    amount: _sum.amount || 0,
  };
}
export async function aggregateDonationsByAcknowledgement(client: Database, id: number) {
  const { _sum, _count } = await client.donation.aggregate({
    where: { acknowledgement: { id } },
    _sum: { amount: true },
    _count: true,
  });
  return {
    amount: _sum.amount ?? 0,
    count: _count,
  };
}
export async function groupDonationsByAcknowledgements(client: Database, ids: number[]) {
  return await client.donation.groupBy({
    by: ['acknowledgementTag'],
    where: { acknowledgement: { id: { in: ids } } },
    _sum: { amount: true },
    _count: true,
  });
}
