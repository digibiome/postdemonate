'use server';
import { ActionResult } from '@/domain/types';
import { auth } from '@/libraries/better-auth/server';
import { redirect } from 'next/navigation';
import { ZodSafeParseResult } from 'zod';
import { zfd } from 'zod-form-data';
interface PhoneRequestDTO {
  tag: string;
  code: string;
  phone: string;
}
const PhoneRequestShape = {
  tag: zfd.text(),
  code: zfd.text(),
  phone: zfd.text(),
};
const PhoneRequestSchema = zfd.formData(PhoneRequestShape);
interface OTPRequestDTO extends PhoneRequestDTO {
  otp: string;
}
const OTPRequestSchema = zfd.formData({ ...PhoneRequestShape, otp: zfd.text() });
export async function verifyPhone(prevState: ActionResult | undefined, formData: FormData) {
  const { success, error, data }: ZodSafeParseResult<PhoneRequestDTO> =
    PhoneRequestSchema.safeParse({
      tag: formData.get('tag'),
      code: formData.get('code'),
      phone: formData.get('phone'),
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
  const whatsAppResponse = await auth.api.sendPhoneNumberOTP({
    body: {
      phoneNumber: data.code + data.phone,
    },
  });
  console.log(whatsAppResponse);
  redirect(
    `/activate/otp?tag=${encodeURIComponent(data.tag)}&code=${encodeURIComponent(data.code)}&phone=${encodeURIComponent(data.phone)}`,
  );
}
export async function changePhone(prevState: ActionResult | undefined, formData: FormData) {
  const { success, error, data }: ZodSafeParseResult<PhoneRequestDTO> =
    PhoneRequestSchema.safeParse({
      tag: formData.get('tag'),
      code: formData.get('code'),
      phone: formData.get('phone'),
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
  redirect(
    `/activate?tag=${encodeURIComponent(data.tag)}&code=${encodeURIComponent(data.code)}&phone=${encodeURIComponent(data.phone)}`,
  );
}
export async function verifyOTP(prevState: ActionResult | undefined, formData: FormData) {
  const { success, error, data }: ZodSafeParseResult<OTPRequestDTO> = OTPRequestSchema.safeParse({
    tag: formData.get('tag'),
    code: formData.get('code'),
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
      phoneNumber: data.code + data.phone,
      code: data.otp,
    },
  });
  redirect(`/${encodeURIComponent(data.tag)}`);
}
