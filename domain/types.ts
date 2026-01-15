import { verifyDonationForTracking } from '@/domain/verification/tracking';
export type ActionResult<T = unknown> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; errorCode: PropertyKey; message: string; field?: string };

export type VerifiedDonationForTracking = Awaited<ReturnType<typeof verifyDonationForTracking>>;
