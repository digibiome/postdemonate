import { authClient } from '@/libraries/globals';

export enum Step {
  Phone = 'phone',
  Otp = 'otp',
  Success = 'success',
}
export type AuthFormDetails = {
  step: Step;
  phone?: string;
  otp?: string;
};
export async function setStep(previous: AuthFormDetails, formData: FormData) {
  if (formData.get('cancel')) {
    return { step: Step.Phone, phone: '', otp: '' };
  }
  if (formData.get('change') === 'true') {
    return { step: Step.Phone, phone: formData.get('phone') as string, otp: '' };
  }
  switch (previous.step) {
    case Step.Phone:
      return await handlePhone(formData);
    case Step.Otp:
      return await handleOtp(formData);
    case Step.Success:
      return { step: Step.Phone, phone: '', otp: '' };
    default:
      return { step: Step.Phone };
  }
}
async function handlePhone(formData: FormData): Promise<AuthFormDetails> {
  function sanitise(phone: string) {
    return '+' + phone.replace(/[^0-9]/g, '');
  }
  const phone = sanitise(formData.get('phone') as string);
  if (phone.length > 0) {
    console.log(phone);
    try {
      await authClient.phoneNumber.sendOtp({
        phoneNumber: phone,
      });
    } catch (error) {
      console.log(error);
    }
  }
  return { step: Step.Otp, phone, otp: '' };
}
async function handleOtp(formData: FormData): Promise<AuthFormDetails> {
  const phone = formData.get('phone') as string;
  const otp = formData.get('otp') as string;
  if (otp.length !== 6) {
    return { step: Step.Phone, phone, otp: '' };
  }
  try {
    await authClient.phoneNumber.verify({
      phoneNumber: phone,
      code: otp,
    });
  } catch (error) {
    console.log(error);
    return { step: Step.Phone, phone, otp: '' };
  } finally {
    return { step: Step.Success, phone: '', otp: '' };
  }
}
