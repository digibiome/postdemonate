'use client';
import PhoneInput from '@/components/auth/phone/phone';
import { ActionResult } from '@/domain/types';
import { changePhone, verifyOTP } from '@/services/account/phone/activation';
import { useRouter, useSearchParams } from 'next/navigation';
import { useActionState } from 'react';

export default function OTP() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const codeParam = searchParams.get('code');
  const phoneParam = searchParams.get('phone');
  if (codeParam === null || phoneParam === null) return router.back();
  const tagParam = searchParams.get('tag');
  const code = decodeURIComponent(codeParam);
  const phone = decodeURIComponent(phoneParam);

  const [status, formAction, isPending] = useActionState<ActionResult | undefined, FormData>(
    verifyOTP,
    undefined,
  );

  const [changePhoneStatus, changePhoneAction, changePhoneIsPending] = useActionState<
    ActionResult | undefined,
    FormData
  >(changePhone, undefined);
  return (
    <form action={formAction}>
      <input value={decodeURIComponent(tagParam || '')} type="hidden" name="tag" />
      <div>
        <PhoneInput code={code} phone={phone} />
        <button type="submit" formAction={changePhoneAction}>
          {changePhoneIsPending ? '...' : 'Change'}
        </button>
      </div>
      <label htmlFor="otp">OTP</label>
      <input type="number" name="otp" id="otp" autoComplete="one-time-code" />
      <button type="submit">{isPending ? '...' : 'Verify'}</button>
    </form>
  );
}
