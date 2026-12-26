import { DomainError, type DomainErrorCode } from '@/domain/errors';
import { mapDonateError } from '@/domain/errors/donation';
import { ActionResult } from '@/domain/types';
import { formatTimestamp } from '@/domain/tags';
import { verifyDonationAmountWithClient } from '@/domain/verification/donation';
import { verifyPartnershipForDonationTaggingWithClient } from '@/domain/verification/partnership';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { displayAmount } from '@/libraries/money';
import { prisma } from '@/libraries/prisma';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { DonateResponse } from '@/services/collection/types';
import { retry } from '@/system/retry';
import { getNextOccurrence } from '@/system/scheduling/cron';
import { recordDomainFailure, recordSystemFailure } from '@/system/telemetry';

/**
 * Creates a donation, returning any failure as an `ActionResult`.
 * Failures do not throw, so do not call this inside a transaction that must roll back.
 */
export async function createDonationWithClient(
  tx: TransactionClient,
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  try {
    return await processDonation(tx, data);
  } catch (error) {
    const context = {
      operation: 'createDonation',
      partnershipId: data.partnershipId,
      pointId: data.pointId,
    };
    if (error instanceof DomainError) {
      recordDomainFailure(error as DomainError<DomainErrorCode>, context);
    } else {
      recordSystemFailure(error, context);
    }
    return mapDonateError(error);
  }
}

async function processDonation(
  tx: TransactionClient,
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  await verifyDonationAmountWithClient(tx, data);
  const { dues, tags, slug } = await verifyPartnershipForDonationTaggingWithClient(
    tx,
    data.partnershipId,
    data.pointId,
  );
  const createdAt = data.timestamp || new Date();
  const tag = [
    tags.service,
    tags.charity,
    tags.campaign,
    tags.merchant,
    tags.site,
    tags.point,
    data.currency,
    displayAmount(data.amount),
    formatTimestamp(createdAt, data.timezone),
    `V${tags.version}`,
  ].join('-');
  const acknowledgement = await retry(
    () =>
      ensureOpenAcknowledgement(tx, {
        partnershipId: data.partnershipId,
        scheduled: false,
      }),
    3,
  );
  const donation = await recordDonation(tx, {
    partnershipId: data.partnershipId,
    pointId: data.pointId,
    currency: data.currency,
    amount: data.amount,
    tag,
    createdAt,
    dueRemit: getNextOccurrence(dues.remittance, createdAt),
    dueRelease: getNextOccurrence(dues.settlement, createdAt),
    acknowledgementTag: acknowledgement.tag,
  });
  return {
    ok: true,
    data: { tag: donation.tag, slug },
    message: `Donation created: ${donation.tag}`,
  };
}

export async function createDonation(
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  return await createDonationWithClient(prisma, data);
}
