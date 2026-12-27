import { DomainError, type DomainErrorCode } from '@/domain/errors';
import { AcknowledgementErrorCode } from '@/domain/errors/acknowledgement';
import { mapDonateError } from '@/domain/errors/donation';
import { ActionResult } from '@/domain/types';
import { verifyDonationAmountWithClient } from '@/domain/verification/donation';
import { verifyPartnershipForDonationTaggingWithClient } from '@/domain/verification/partnership';
import type { PrismaClient } from '@/database/resources/client';
import { inTransaction, prisma } from '@/libraries/prisma';
import { holdOpenPeriod } from '@/repositories/acknowledgement';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgement';
import { composeDonation } from '@/services/collection/compose';
import { DonateResponse } from '@/services/collection/types';
import { retry } from '@/system/retry';
import { recordDomainFailure, recordSystemFailure } from '@/system/telemetry';

/** A period closes at most once an hour, so a second one closing meanwhile is already unlikely. */
const PERIOD_ATTEMPTS = 5;

/**
 * Creates a donation, returning any failure as an `ActionResult`. Opening its period and
 * recording the donation are two transactions: stopped in between, it leaves an open period that
 * the next donation uses.
 */
export async function createDonationWithClient(
  client: PrismaClient,
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  try {
    return await processDonation(client, data);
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
  client: PrismaClient,
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  await verifyDonationAmountWithClient(client, data);
  const partnership = await verifyPartnershipForDonationTaggingWithClient(
    client,
    data.partnershipId,
    data.pointId,
  );
  for (let attempt = 1; attempt <= PERIOD_ATTEMPTS; attempt += 1) {
    const acknowledgement = await retry(
      () =>
        ensureOpenAcknowledgement(client, {
          partnershipId: data.partnershipId,
          scheduled: false,
        }),
      3,
    );
    const donation = await inTransaction(client, async (tx) => {
      if (!(await holdOpenPeriod(tx, acknowledgement))) return null;
      return await recordDonation(
        tx,
        composeDonation(partnership, {
          ...data,
          createdAt: data.timestamp ?? new Date(),
          acknowledgementTag: acknowledgement.tag,
        }),
      );
    });
    // The period closed after it was found, so the donation belongs to the next one.
    if (donation === null) continue;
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
  throw new DomainError(AcknowledgementErrorCode.ACKNOWLEDGEMENT_CANNOT_OPEN);
}

export async function createDonation(
  data: DonationRequestDTO,
): Promise<ActionResult<DonateResponse>> {
  return await createDonationWithClient(prisma, data);
}
