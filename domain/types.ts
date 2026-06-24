import { verifyDonationForTracking } from '@/domain/verification/tracking';

export type ActionError = {
  errorCode: PropertyKey;
  message: string;
  field?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};
export type ActionRedirect = {
  redirectTo: string;
};
export type ActionOTPResent = {
  resendAvailableAt: string;
};
export type ActionState = ActionError | ActionRedirect | ActionOTPResent | void;

export type ActionResult<T> =
  | { ok: true; data: T; message?: string }
  | ({ ok: false } & ActionError);

export type VerifiedDonationForTracking = Awaited<ReturnType<typeof verifyDonationForTracking>>;
