import type { Transaction } from '@/libraries/prisma';

/**
 * Makes everything that opens, closes or issues a merchant's periods take turns. The second one
 * then finds what the first one did, instead of opening the same period again. Take this lock
 * before any lock on a remittance or an acknowledgement.
 */
export async function lockMerchant(tx: Transaction, merchantId: number) {
  await tx.$queryRaw`SELECT 1 FROM "Merchant" WHERE "id" = ${merchantId} FOR NO KEY UPDATE`;
}

/** `lockMerchant` for the merchant of a partnership. */
export async function lockPartnershipMerchant(tx: Transaction, partnershipId: number) {
  await tx.$queryRaw`
    SELECT 1 FROM "Merchant" JOIN "Partnership" ON "Partnership"."merchantId" = "Merchant"."id"
    WHERE "Partnership"."id" = ${partnershipId} FOR NO KEY UPDATE OF "Merchant"`;
}
