'use server';
import { describeDonationFailure } from '@/actions/collection/errors';
import type { ActionResult } from '@/actions/result';
import { parseTimezone } from '@/domain/timezone';
import { ensureSession } from '@/services/account/session/server';
import { createDonation } from '@/services/collection/donation';
import { fillAcknowledgement } from '@/services/collection/generation';
import type { DonationRequest, RecordedDonation } from '@/services/collection/types';
import { resolveDemoDonationTarget } from '@/services/demo';
import { ensureScheduler } from '@/system/scheduling/alarm/scheduler';
import { after } from 'next/server';
import { redirect } from 'next/navigation';
import z, { ZodSafeParseResult } from 'zod';
import { zfd } from 'zod-form-data';
import { log } from '@/system/telemetry';

export async function handleDonate(
  _previous: ActionResult<never> | undefined,
  formData: FormData,
): Promise<ActionResult<never>> {
  const parsed = parseDonationForm(formData);
  if (!parsed.ok) return parsed;

  let target;
  try {
    target = await resolveDemoDonationTarget(parsed.data.demoKey);
  } catch (error) {
    log.error('Demo donation configuration is unavailable', error, {
      demoKey: parsed.data.demoKey,
    });
    return {
      ok: false,
      errorCode: 'DEMO_UNAVAILABLE',
      field: 'demoKey',
      message: 'This demo is temporarily unavailable.',
    };
  }

  let donation: RecordedDonation;
  try {
    donation = await createDonation({
      ...target,
      amount: parsed.data.amount,
      timezone: parsed.data.timezone,
    });
  } catch (error) {
    return describeDonationFailure(error);
  }

  // A donation needs the scheduler to progress; restart the chain if it stopped.
  after(async () => {
    try {
      await ensureScheduler();
    } catch (error) {
      log.error('Scheduler ensure after donation failed', error);
    }
  });

  // The donor goes straight to the receipt; the report fills up behind them.
  const { acknowledgementTag } = donation;
  after(async () => {
    await fillAcknowledgement({ tag: acknowledgementTag, trigger: 'post-donation' });
  });

  await ensureSession();

  redirect(`/${parsed.data.demoKey}/receipt/${donation.tag}`);
}

type DemoDonationRequest = Pick<DonationRequest, 'amount' | 'timezone'> & {
  demoKey: string;
};

function parseDonationForm(formData: FormData): ActionResult<DemoDonationRequest> {
  const DonationRequestSchema = zfd.formData({
    demoKey: zfd.text().pipe(z.string().min(1)),
    amount: zfd.numeric(),
    timezone: z.unknown().transform(parseTimezone),
  });

  const { success, error, data }: ZodSafeParseResult<DemoDonationRequest> =
    DonationRequestSchema.safeParse({
      demoKey: formData.get('demoKey'),
      amount: formData.get('amount'),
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
