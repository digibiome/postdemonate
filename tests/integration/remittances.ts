import type { PrismaClient } from '@/database/resources/client';

/** Stores a closed remittance, with one donation unless the amount is 0. */
export async function createClosedRemittance(
  client: PrismaClient,
  {
    tag,
    journey,
    amount,
    createdAt,
    dueBy,
  }: { tag: string; journey: string; amount: number; createdAt: Date; dueBy: Date },
) {
  const { partnershipId, pointId, partnership } = await client.demoJourney.findUniqueOrThrow({
    where: { key: journey },
    include: { partnership: true },
  });
  const count = amount === 0 ? 0 : 1;
  const closed = {
    amount,
    count,
    createdAt,
    closedBy: createdAt,
    closedAt: createdAt,
    status: 'CLOSED',
    openReason: 'SCHEDULED_ROTATION',
    closeReason: 'SCHEDULED_ROTATION',
  } as const;
  await client.remittance.create({
    data: { ...closed, tag, merchantId: partnership.merchantId, balance: amount, dueBy },
  });
  const acknowledgementTag = tag.replace('REM-', 'ACK-');
  await client.acknowledgement.create({
    data: { ...closed, tag: acknowledgementTag, partnershipId, remittanceTag: tag },
  });
  if (amount > 0) {
    await client.donation.create({
      data: {
        tag: tag.replace('REM-', 'DON-'),
        partnershipId,
        pointId,
        acknowledgementTag,
        amount,
        createdAt,
        dueRemit: dueBy,
        dueRelease: dueBy,
      },
    });
  }
}
