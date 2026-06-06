'use server';
import { ActionResult } from '@/domain/types';
import { auth } from '@/libraries/better-auth/server';
import { redirect } from 'next/navigation';
import { ZodSafeParseResult } from 'zod';
import { zfd } from 'zod-form-data';
interface OTPRequestDTO {
  phone: string;
  otp: string;
}
export async function verifyOTP(prevState: ActionResult | undefined, formData: FormData) {
  const OTPRequestSchema = zfd.formData({
    phone: zfd.text(),
    otp: zfd.text(),
  });
  const { success, error, data }: ZodSafeParseResult<OTPRequestDTO> = OTPRequestSchema.safeParse({
    phone: formData.get('phone'),
    otp: formData.get('otp'),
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
  await auth.api.verifyPhoneNumber({
    body: {
      phoneNumber: data.phone,
      code: data.otp,
      disableSession: false,
      updatePhoneNumber: false,
    },
  });
  redirect('/activate/success');
}
