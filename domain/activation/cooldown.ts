export const ACTIVATION_OTP_COOLDOWN_MS = 30_000;

export function activationOTPResendAvailableAt(requestedAt: Date) {
  return new Date(requestedAt.getTime() + ACTIVATION_OTP_COOLDOWN_MS);
}

export function canResendActivationOTP(requestedAt: Date, now = new Date()) {
  return now.getTime() >= activationOTPResendAvailableAt(requestedAt).getTime();
}
