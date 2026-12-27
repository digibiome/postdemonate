import type { Database } from '@/libraries/prisma';
import { DomainError } from '@/domain/errors';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { correctRemittanceCount } from '@/repositories/advice-count';

export async function verifyMerchantForRemittanceAdvice(client: Database, merchantId: number) {
  const merchant = await client.merchant.findFirst({
    where: { id: merchantId },
    select: {
      id: true,
      tag: true,
      remittanceDue: true,
      remittanceAdviceFrequency: true,
      remittanceAdviceCount: true,
    },
  });
  if (merchant === null) throw new DomainError(MerchantErrorCode.MERCHANT_ID_INVALID);
  if (merchant.tag === null) throw new DomainError(MerchantErrorCode.MERCHANT_TAG_MISSING);
  merchant.remittanceAdviceCount = await correctRemittanceCount(
    client,
    merchant.id,
    merchant.remittanceAdviceCount,
  );
  return merchant;
}
