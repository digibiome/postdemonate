import type { PrismaClient } from '@/database/resources/client';
import { loadDemo, loadTrusteeAccount } from '@/tests/integration/demos';
import { createReceivedRemittance } from '@/tests/integration/remittances';

/** Stores a settlement that still has to be paid to McGyver's charity, with one donation. */
export async function createScheduledSettlement(
  client: PrismaClient,
  { tag, ...rest }: { tag: string; amount: number; createdAt: Date; dueBy: Date },
) {
  const { amount } = rest;
  const { charityId } = await loadDemo(client, 'mcgyver');
  const { id: trusteeAccountId } = await loadTrusteeAccount(client);
  await client.settlement.create({
    data: { ...rest, tag, trusteeAccountId, charityId, balance: amount, count: 1 },
  });
  const { donationTag } = await createReceivedRemittance(client, {
    ...rest,
    tag: tag.replace('ADV-', 'REM-'),
  });
  await client.donation.update({
    where: { tag: donationTag },
    data: { status: 'SCHEDULED', settlementTag: tag },
  });
  return { tag, donationTag };
}
