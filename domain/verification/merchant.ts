import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { DomainError } from '@/domain/errors';
import { MerchantErrorCode } from '@/domain/errors/merchant';
import { reconcileMerchantRemittanceCount } from '@/services/collection/reconciliation';

export async function verifyMerchantForRemittanceAdvice(tx: TransactionClient, merchantId: number) {
  const merchant = await tx.merchant.findFirst({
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
    tx,
    merchant.id,
    merchant.remittanceAdviceCount,
  );
  return merchant;
}
