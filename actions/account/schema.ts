import { zfd } from 'zod-form-data';
import { z } from 'zod';

function isSafeRedirectPath(redirect: string) {
  try {
    const path = decodeURIComponent(redirect).trim();
    return (
      !path.startsWith('//') &&
      !path.includes('\\') &&
      !/^[a-z][a-z\d+.-]*:/i.test(path) &&
      !/[\u0000-\u001f\u007f]/.test(path)
    );
  } catch {
    return false;
  }
}

const RedirectSchema = zfd.text(
  z
    .string()
    .refine(isSafeRedirectPath)
    .optional()
    .transform((redirect) => redirect ?? '')
    .catch(''),
);

const CallingCodeSchema = zfd.text(
  z
    .string({ error: 'Select a calling code.' })
    .trim()
    .regex(/^\+\d{1,4}$/, 'Select a valid calling code.'),
);

const PhoneSchema = zfd.text(
  z
    .string({ error: 'Enter a phone number.' })
    .trim()
    .regex(/^\d+$/, 'Use digits only.')
    .min(4, 'Enter at least 4 digits.')
    .max(14, 'Enter no more than 14 digits.'),
);

export const PhoneRequestSchema = zfd.formData(
  z
    .object({
      redirect: RedirectSchema,
      code: CallingCodeSchema,
      phone: PhoneSchema,
    })
    .superRefine(({ code, phone }, context) => {
      if (!/^\+\d{1,4}$/.test(code) || !/^\d+$/.test(phone)) return;
      if (code.length - 1 + phone.length <= 15) return;

      context.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'The complete phone number cannot exceed 15 digits.',
      });
    }),
);

export const OTPRequestSchema = zfd.formData({
  redirect: RedirectSchema,
  otp: zfd.text(
    z
      .string({ error: 'Enter the OTP.' })
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit OTP.'),
  ),
});
