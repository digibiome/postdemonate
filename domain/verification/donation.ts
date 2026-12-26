import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { isAllowedDemoAmount } from '@/domain/demo';
import { DomainError } from '@/domain/errors';
import { DonationErrorCode } from '@/domain/errors/donation';

/**
 * Amounts must be positive integer minor units. A partnership and point that belong
 * to a demo journey also accept only the amounts that journey offers.
 */
export async function verifyDonationAmountWithClient(
  tx: TransactionClient,
  data: { partnershipId: number; pointId: number; amount: number },
) {
  const { partnershipId, pointId, amount } = data;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new DomainError(DonationErrorCode.INVALID_AMOUNT, { context: { amount } });
  }
  const journey = await tx.demoJourney.findUnique({
    where: { partnershipId_pointId: { partnershipId, pointId } },
    select: { key: true, defaultAmount: true },
  });
  if (journey !== null && !isAllowedDemoAmount(journey, amount)) {
    throw new DomainError(DonationErrorCode.INVALID_AMOUNT, {
      context: { amount, demoKey: journey.key },
    });
  }
}
