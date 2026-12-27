'use server';
import { parseTimezone } from '@/domain/timezone';
import { ActionResult } from '@/domain/types';
import { DonationRequestDTO } from '@/repositories/types';
import { ensureSession } from '@/services/account/session/server';
import { createDonation } from '@/services/collection/donation';
import { fillAcknowledgement } from '@/services/collection/generation';
import { DonateResponse } from '@/services/collection/types';
import { resolveDemoDonationTarget } from '@/services/demo';
import { ensureScheduler } from '@/system/scheduling/scheduler';
import { after } from 'next/server';
import { redirect } from 'next/navigation';
import z, { ZodSafeParseResult } from 'zod';
import { zfd } from 'zod-form-data';

export async function handleDonate(
  prevState: ActionResult<DonateResponse> | undefined,
  formData: FormData,
): Promise<ActionResult<DonateResponse>> {
  const parsed = parseDonationForm(formData);
  if (!parsed.ok) return parsed;

  let target;
  try {
    target = await resolveDemoDonationTarget(parsed.data.demoKey);
  } catch (error) {
    console.error('Demo donation configuration is unavailable', {
      demoKey: parsed.data.demoKey,
      error,
    });
    return {
      ok: false,
      errorCode: 'DEMO_UNAVAILABLE',
      field: 'demoKey',
      message: 'This demo is temporarily unavailable.',
    };
  }

  const result = await createDonation({
    ...target,
    amount: parsed.data.amount,
    timestamp: parsed.data.timestamp,
    timezone: parsed.data.timezone,
  });
  if (!result.ok) return result;

  // A donation needs the scheduler to progress; restart the chain if it stopped.
  after(async () => {
    try {
      await ensureScheduler();
    } catch (error) {
      console.error('Scheduler ensure after donation failed', error);
    }
  });

  // The donor goes straight to the receipt; the report fills up behind them.
  const { acknowledgementTag } = result.data;
  after(async () => {
    await fillAcknowledgement({ tag: acknowledgementTag, trigger: 'post-donation' });
  });

  await ensureSession();

  redirect(`/${parsed.data.demoKey}/receipt/${result.data.tag}`);
}

type DemoDonationRequest = Pick<DonationRequestDTO, 'amount' | 'timestamp' | 'timezone'> & {
  demoKey: string;
};

function parseDonationForm(formData: FormData): ActionResult<DemoDonationRequest> {
  const DonationRequestSchema = zfd.formData({
    demoKey: zfd.text().pipe(z.string().min(1)),
    amount: zfd.numeric(),
    timestamp: zfd.text().pipe(z.coerce.date()),
    timezone: z.unknown().transform(parseTimezone),
  });

  const { success, error, data }: ZodSafeParseResult<DemoDonationRequest> =
    DonationRequestSchema.safeParse({
      demoKey: formData.get('demoKey'),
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
