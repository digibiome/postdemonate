import type { BankAccountGetPayload } from '@/database/resources/models/BankAccount';
import type { MerchantGetPayload } from '@/database/resources/models/Merchant';
import type { Database } from '@/libraries/prisma';

const merchantSchedules = {
  include: {
    remittanceSimulation: true,
    partnerships: { select: { id: true, campaign: { select: { tag: true } } } },
  },
} as const;
const trusteeSchedules = { include: { settlementSimulation: true } } as const;

export type ScheduledMerchant = MerchantGetPayload<typeof merchantSchedules>;
export type ScheduledTrusteeAccount = BankAccountGetPayload<typeof trusteeSchedules>;

/** Everyone whose schedules make jobs due. */
export async function loadScheduleOwners(client: Database) {
  const [merchants, trusteeAccounts] = await Promise.all([
    client.merchant.findMany(merchantSchedules),
    client.bankAccount.findMany({
      ...trusteeSchedules,
      where: { trusteeships: { some: {} } },
      orderBy: { id: 'asc' },
    }),
  ]);
  if (trusteeAccounts.length === 0) {
    throw new Error('No trustee bank account found for scheduling');
  }
  return { merchants, trusteeAccounts };
}
