'use server';
import { Currency } from '@/database/resources/enums';
import { ActionResult } from '@/domain/types';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureSession } from '@/services/account/session/server';
import { createDonation } from '@/services/collection/donation';
import { DonateResponse } from '@/services/collection/types';
import { redirect } from 'next/navigation';
import z, { ZodSafeParseResult } from 'zod';
import { zfd } from 'zod-form-data';

export async function handleDonate(
  prevState: ActionResult<DonateResponse> | undefined,
  formData: FormData,
): Promise<ActionResult<DonateResponse>> {
  const parsed = parseDonationForm(formData);
  if (!parsed.ok) return parsed;

  const result = await createDonation(parsed.data);
  if (!result.ok) return result;

  await ensureSession();

  const slug = result.data.slug === 'verdant' ? 'besco' : result.data.slug;
  redirect(`/${slug}/receipt/${result.data.tag}`);
}

function parseDonationForm(formData: FormData): ActionResult<DonationRequestDTO> {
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

  return {
    ok: true,
    data,
  };
}
