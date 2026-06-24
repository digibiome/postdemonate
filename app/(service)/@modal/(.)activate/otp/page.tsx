import ActivationModal from '@/components/activate/modal';
import { getActivationOTPResendAvailableAt } from '@/services/account/activation';
import { ensureSession } from '@/services/account/session/server';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; followTag?: string | string[] }>;
}) {
  const query = await searchParams;
  const { user } = await ensureSession();
  const resendAvailableAt = user.phoneNumber
    ? (await getActivationOTPResendAvailableAt(user.phoneNumber))?.toISOString()
    : undefined;
  return (
    <ActivationModal
      step="otp"
      redirect={Array.isArray(query.redirect) ? query.redirect[0] : query.redirect}
      followTag={Array.isArray(query.followTag) ? query.followTag[0] : query.followTag}
      resendAvailableAt={resendAvailableAt}
    />
  );
}
