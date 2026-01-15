'use server';
import { Currency } from '@/database/resources/enums';
import { mapDonateError } from '@/domain/errors/donation';
import { ActionResult } from '@/domain/types';
import { withDomainResult } from '@/domain/utilities';
import { verifyPartnershipForDonationTagging } from '@/domain/verification/partnership';
import { prisma } from '@/libraries/prisma';
import { formatAmount, formatTimestamp, getFutureDate, retry } from '@/libraries/utilities';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import z from 'zod';
import { zfd } from 'zod-form-data';

export async function handleDonate(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  return withDomainResult(donate, mapDonateError)(_prevState, formData);
}
async function donate(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const DonationRequestSchema = zfd.formData({
    partnershipId: zfd.numeric(),
    pointId: zfd.numeric(),
    currency: zfd.text().pipe(z.enum(Currency)),
    amount: zfd.numeric(),
    timestamp: zfd.text().pipe(z.coerce.date()),
    timezone: zfd.text(),
  });
  const donationRequest: DonationRequestDTO = DonationRequestSchema.parse({
    partnershipId: formData.get('partnershipId'),
    pointId: formData.get('pointId'),
    currency: formData.get('currency'),
    amount: formData.get('amount'),
    timestamp: formData.get('timestamp'),
    timezone: formData.get('timezone'),
  });
  const { dues, tags } = await verifyPartnershipForDonationTagging(
    donationRequest.partnershipId,
    donationRequest.pointId,
  );
  const createdAt = donationRequest.timestamp || new Date();
  const tag = [
    tags.service,
    tags.charity,
    tags.campaign,
    tags.merchant,
    tags.site,
    tags.point,
    donationRequest.currency,
    formatAmount(donationRequest.amount),
    formatTimestamp(createdAt, donationRequest.timezone),
    `V${tags.version}`,
  ].join('-');
  const donation = prisma.$transaction(async (tx) => {
    const acknowledgement = await retry(
      () =>
        ensureOpenAcknowledgement(tx, {
          partnershipId: donationRequest.partnershipId,
          scheduled: false,
        }),
      3,
    );
    const { timezone, timestamp, ...donationDTO } = donationRequest;
    const donation = await recordDonation(tx, {
      ...donationDTO,
      tag,
      createdAt,
      dueRemit: getFutureDate(dues.remittance, createdAt),
      dueRelease: getFutureDate(dues.settlement, createdAt),
      acknowledgementTag: acknowledgement.tag,
    });
    return donation;
  });
  return { ok: true, message: `Donation created: ${(await donation).tag}` };
}
