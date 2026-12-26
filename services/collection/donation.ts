import { DomainError, type DomainErrorCode } from '@/domain/errors';
import { mapDonateError } from '@/domain/errors/donation';
import { ActionResult } from '@/domain/types';
import { verifyDonationAmountWithClient } from '@/domain/verification/donation';
import { verifyPartnershipForDonationTaggingWithClient } from '@/domain/verification/partnership';
import type { TransactionClient } from '@/database/resources/internal/prismaNamespace';
import { prisma } from '@/libraries/prisma';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { composeDonation } from '@/services/collection/compose';
import { DonateResponse } from '@/services/collection/types';
import { retry } from '@/system/retry';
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
  const partnership = await verifyPartnershipForDonationTaggingWithClient(
    tx,
    data.partnershipId,
    data.pointId,
  );
  const acknowledgement = await retry(
    () =>
      ensureOpenAcknowledgement(tx, {
        partnershipId: data.partnershipId,
        scheduled: false,
      }),
    3,
  );
  const donation = await recordDonation(
    tx,
    composeDonation(partnership, {
      ...data,
      createdAt: data.timestamp || new Date(),
      acknowledgementTag: acknowledgement.tag,
    }),
  );
  return {
    ok: true,
    data: {
      tag: donation.tag,
      slug: partnership.slug,
      acknowledgementTag: acknowledgement.tag,
    },
    message: `Donation created: ${donation.tag}`,
  };
}

export async function createDonation(
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  return await createDonationWithClient(prisma, data);
}
