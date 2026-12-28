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

/** Where to go once signed in. */
export function finalRedirectPath(redirect: string) {
  const path = decodeURIComponent(redirect);
  if (path.length === 0) return '/donations';
  return path.startsWith('/') ? path : `/${path}`;
}

const RedirectSchema = zfd.text(
  z
    .string()
    .refine(isSafeRedirectPath)
    .optional()
    .transform((redirect) => redirect ?? '')
    .catch(''),
);

const EmailSchema = zfd.text(
  z
    .string({ error: 'Enter your email address.' })
    .trim()
    .toLowerCase()
    .max(254, 'Enter a valid email address.')
    .pipe(z.email('Enter a valid email address.')),
);

const NewPasswordSchema = zfd.text(
  z
    .string({ error: 'Choose a password.' })
    .min(8, 'Use at least 8 characters.')
    .max(128, 'Use no more than 128 characters.'),
);

export const CreateAccountSchema = zfd.formData({
  redirect: RedirectSchema,
  email: EmailSchema,
  password: NewPasswordSchema,
});

export const SignInSchema = zfd.formData({
  redirect: RedirectSchema,
  email: EmailSchema,
  password: zfd.text(
    z.string({ error: 'Enter your password.' }).max(128, 'Use no more than 128 characters.'),
  ),
});

export const RequestResetSchema = zfd.formData({ email: EmailSchema });

const TokenSchema = zfd.text(z.string().max(128).catch(''));

export const ConfirmEmailSchema = zfd.formData({ token: TokenSchema });

export const ResetPasswordSchema = zfd.formData({
  token: TokenSchema,
  password: NewPasswordSchema,
});
