import type { Database } from '@/libraries/prisma';

// Merchants and charities store how many records they have, to number the next one. A stored
// number that is too low would give out a used tag, so it is raised to the real number. It is
// never lowered, because deleted records have used their numbers too.

async function raiseCount(
  storedCount: number,
  actualCount: number,
  save: (count: number) => Promise<unknown>,
) {
  if (storedCount < actualCount) await save(actualCount);
  return Math.max(storedCount, actualCount);
}

export async function correctAcknowledgementCount(
  client: Database,
  merchantId: number,
  storedCount: number,
) {
  const actualCount = await client.acknowledgement.count({
    where: { partnership: { merchantId } },
  });
  return await raiseCount(storedCount, actualCount, (acknowledgementCount) =>
    client.merchant.update({ where: { id: merchantId }, data: { acknowledgementCount } }),
  );
}

export async function correctRemittanceCount(
  client: Database,
  merchantId: number,
  storedCount: number,
) {
  const actualCount = await client.remittance.count({ where: { merchantId } });
  return await raiseCount(storedCount, actualCount, (remittanceAdviceCount) =>
    client.merchant.update({ where: { id: merchantId }, data: { remittanceAdviceCount } }),
  );
}

export async function correctSettlementCount(
  client: Database,
  charityId: number,
  storedCount: number,
) {
  const actualCount = await client.settlement.count({ where: { charityId } });
  return await raiseCount(storedCount, actualCount, (settlementAdviceCount) =>
    client.charity.update({ where: { id: charityId }, data: { settlementAdviceCount } }),
  );
}
