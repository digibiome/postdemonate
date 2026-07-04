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

const FollowTagSchema = zfd.text(
  z
    .string()
    .trim()
    .max(256)
    .refine((tag) => !tag.includes('/') && !/[\u0000-\u001f\u007f]/.test(tag))
    .optional()
    .transform((tag) => tag ?? '')
    .catch(''),
);

const TimezoneSchema = zfd.text(
  z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional()
    .default('Asia/Kuala_Lumpur')
    .catch('Asia/Kuala_Lumpur'),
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
      followTag: FollowTagSchema,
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
  followTag: FollowTagSchema,
  timezone: TimezoneSchema,
  otp: zfd.text(
    z
      .string({ error: 'Enter the OTP.' })
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit OTP.'),
  ),
});

export const PhoneChangeOTPRequestSchema = zfd.formData({
  code: CallingCodeSchema,
  phone: PhoneSchema,
  otp: zfd.text(
    z
      .string({ error: 'Enter the OTP.' })
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit OTP.'),
  ),
});

export const PhoneChangeContextSchema = zfd.formData({
  code: CallingCodeSchema,
  phone: PhoneSchema,
});

export const ActivationContextSchema = zfd.formData({
  redirect: RedirectSchema,
  followTag: FollowTagSchema,
});
