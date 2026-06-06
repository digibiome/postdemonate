'use client';
import PhoneInput from '@/components/auth/phone/phone';
import { ActionResult } from '@/domain/types';
import { verifyPhone } from '@/services/account/phone/activation';
import { useRouter, useSearchParams } from 'next/navigation';
import { useActionState } from 'react';

export default function Activate() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const codeParam = searchParams.get('code');
  const phoneParam = searchParams.get('phone');
  const tagParam = searchParams.get('tag');
  const [status, formAction, isPending] = useActionState<ActionResult | undefined, FormData>(
    verifyPhone,
    undefined,
  );
  console.log(status);
  return (
    <form className="grid gap-2 place-self-center-safe" action={formAction}>
      <input
        value={decodeURIComponent(tagParam || 'donations')}
        type="hidden"
        name="tag"
        id="tag"
      />
      <PhoneInput
        code={codeParam ? decodeURIComponent(codeParam) : undefined}
        phone={phoneParam ? decodeURIComponent(phoneParam) : undefined}
      />
      <button className="rounded bg-[#0000ff] px-4 py-2.5 text-white" type="submit">
        {isPending ? '...' : 'Request OTP'}
      </button>
    </form>
  );
}
