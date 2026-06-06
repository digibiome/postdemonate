'use server';
import { Currency } from '@/database/resources/enums';
import { ActionResult } from '@/domain/types';
import { verifyPartnershipForDonationTagging } from '@/domain/verification/partnership';
import { prisma } from '@/libraries/prisma';
import { formatAmount, formatTimestamp, getFutureDate, retry } from '@/libraries/utilities';
import { recordDonation } from '@/repositories/donation';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureOpenAcknowledgement } from '@/services/collection/acknowledgment';
import { DonateResponse } from '@/services/collection/types';
import { redirect } from 'next/navigation';
import z, { ZodSafeParseResult } from 'zod';
import { zfd } from 'zod-form-data';

export async function handleDonate(
  prevState: ActionResult<DonateResponse> | undefined,
  formData: FormData,
) {
  const result = await donate(formData);
  if (result.ok === false || result.data === undefined) return result;
  if (result.data.slug === 'verdant') result.data.slug = 'besco';
  redirect(`/${result.data.slug}/receipt/${result.data.tag}`);
}
async function donate(formData: FormData): Promise<ActionResult<DonateResponse>> {
  const DonationRequestSchema = zfd.formData({
    partnershipId: zfd.numeric(),
    pointId: zfd.numeric(),
    currency: zfd.text().pipe(z.enum(Currency)),
    amount: zfd.numeric(),
    timestamp: zfd.text().pipe(z.coerce.date()),
    timezone: zfd.text(),
  });
  const { success, error, data }: ZodSafeParseResult<DonationRequestDTO> =
    DonationRequestSchema.safeParse({
      partnershipId: formData.get('partnershipId'),
      pointId: formData.get('pointId'),
      currency: formData.get('currency'),
      amount: formData.get('amount'),
      timestamp: formData.get('timestamp'),
      timezone: formData.get('timezone'),
    });
  if (!success || data === undefined) {
    const issue = error.issues[0];
    return {
      ok: false,
      errorCode: 'INVALID_FORM',
      message: issue.message,
      field: issue.path.join('.'),
    };
  }
  const { dues, tags, slug } = await verifyPartnershipForDonationTagging(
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
    formatAmount(data.amount),
    formatTimestamp(createdAt, data.timezone),
    `V${tags.version}`,
  ].join('-');
  const donation = await prisma.$transaction(async (tx) => {
    const acknowledgement = await retry(
      () =>
        ensureOpenAcknowledgement(tx, {
          partnershipId: data.partnershipId,
          scheduled: false,
        }),
      3,
    );
    const { timezone, timestamp, ...donationDTO } = data;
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
  return {
    ok: true,
    data: { tag: donation.tag, slug },
    message: `Donation created: ${(await donation).tag}`,
  };
}
