import { DomainError } from '@/domain/errors';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { prisma } from '@/libraries/prisma';
import { reconcileMerchantRemittanceCount } from '@/services/collection/reconciliation';

export async function verifyMerchantForRemittanceAdvice(merchantId: number) {
  const merchant = await prisma.merchant.findFirst({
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
  merchant.remittanceAdviceCount = await reconcileMerchantRemittanceCount(
    merchant.id,
    merchant.remittanceAdviceCount,
  );
  return merchant;
}
