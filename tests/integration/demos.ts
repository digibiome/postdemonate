import type { PrismaClient } from '@/database/resources/client';

/** The IDs behind one of the seeded demos, such as `mcgyver`. */
export async function loadDemo(client: PrismaClient, key: string) {
  const { partnershipId, pointId, partnership } = await client.demoJourney.findUniqueOrThrow({
    where: { key },
    include: { partnership: { include: { campaign: true } } },
  });
  return {
    partnershipId,
    pointId,
    merchantId: partnership.merchantId,
    charityId: partnership.campaign.charityId,
  };
}

/** The bank account that every seeded shop pays into. */
export async function loadTrusteeAccount(client: PrismaClient) {
  return await client.bankAccount.findUniqueOrThrow({ where: { tag: 'KULMBB' } });
}

/**
 * Adds a second trustee account. It serves the seeded shops too, unless `ownService` gives it a
 * service without shops.
 */
export async function addTrusteeAccount(
  client: PrismaClient,
  {
    tag,
    balance = 0,
    reconciliationFrequency,
    settlementAdviceFrequency,
    ownService = false,
  }: {
    tag: string;
    balance?: number;
    reconciliationFrequency?: string;
    settlementAdviceFrequency?: string;
    ownService?: boolean;
  },
) {
  const { id: seededId, orgId } = await loadTrusteeAccount(client);
  const { trusteeId, service } = await client.trusteeship.findFirstOrThrow({
    where: { bankAccountId: seededId },
    include: { service: true },
  });
  const { distributorId, vendorId, currency } = service;
  const { id: serviceId } = ownService
    ? await client.service.create({ data: { distributorId, vendorId, currency, tag } })
    : service;
  return await client.bankAccount.create({
    data: {
      orgId,
      tag,
      balance,
      reconciliationFrequency,
      settlementAdviceFrequency,
      trusteeships: { create: { serviceId, trusteeId } },
    },
  });
}
