import type { PrismaClient } from '@/database/resources/client';
import type { DonationStatus, RemittanceStatus } from '@/database/resources/enums';
import { loadDemo } from '@/tests/integration/demos';

type RemittanceSituation = {
  tag: string;
  journey: string;
  amount: number;
  createdAt: Date;
  dueBy: Date;
};

/** Stores a remittance with a closed report and one donation, unless the amount is 0. */
async function createRemittance(
  client: PrismaClient,
  { tag, journey, amount, createdAt, dueBy }: RemittanceSituation,
  remittance: { status: RemittanceStatus; balance: number; issuedAt?: Date; receivedAt?: Date },
  donation: { status?: DonationStatus; issuedAt?: Date; remittedAt?: Date } = {},
) {
  const { partnershipId, pointId, merchantId } = await loadDemo(client, journey);
  const closed = {
    amount,
    count: amount === 0 ? 0 : 1,
    createdAt,
    closedBy: createdAt,
    closedAt: createdAt,
    openReason: 'SCHEDULED_ROTATION',
    closeReason: 'SCHEDULED_ROTATION',
  } as const;
  await client.remittance.create({ data: { ...closed, ...remittance, tag, merchantId, dueBy } });
  const acknowledgementTag = tag.replace('REM-', 'ACK-');
  await client.acknowledgement.create({
    data: {
      ...closed,
      status: 'CLOSED',
      tag: acknowledgementTag,
      partnershipId,
      remittanceTag: tag,
    },
  });
  const donationTag = tag.replace('REM-', 'DON-');
  if (amount > 0) {
    await client.donation.create({
      data: {
        ...donation,
        tag: donationTag,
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
  return { tag, donationTag };
}

/** Stores a closed remittance, with one donation unless the amount is 0. */
export async function createClosedRemittance(client: PrismaClient, situation: RemittanceSituation) {
  return await createRemittance(client, situation, {
    status: 'CLOSED',
    balance: situation.amount,
  });
}

/** Stores a remittance that a shop still has to pay. With a past `dueBy`, it is overdue. */
export async function createIssuedRemittance(
  client: PrismaClient,
  { journey = 'mcgyver', ...rest }: Omit<RemittanceSituation, 'journey'> & { journey?: string },
) {
  const { amount, createdAt } = rest;
  return await createRemittance(
    client,
    { ...rest, journey },
    { status: 'ISSUED', balance: amount, issuedAt: createdAt },
    { status: 'ACKNOWLEDGED', issuedAt: createdAt },
  );
}

/** Stores a remittance that a shop has paid, so its donation can go to the charity. */
export async function createReceivedRemittance(
  client: PrismaClient,
  { journey = 'mcgyver', ...rest }: Omit<RemittanceSituation, 'journey'> & { journey?: string },
) {
  const { createdAt } = rest;
  return await createRemittance(
    client,
    { ...rest, journey },
    { status: 'RECEIVED', balance: 0, issuedAt: createdAt, receivedAt: createdAt },
    { status: 'REMITTED', issuedAt: createdAt, remittedAt: createdAt },
  );
}
