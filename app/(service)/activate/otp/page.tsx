import PhoneOTPForm from '@/components/activate/otp';
import ActivationPanel from '@/components/activate/panel';
import Header from '@/components/shared/header';
import { getActivationOTPResendAvailableAt } from '@/services/account/activation';
import { ensureSession } from '@/services/account/session/server';

export default async function OTP({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[]; followTag?: string | string[] }>;
}) {
  const query = await searchParams;
  const redirectParam = query.redirect;
  const redirect = Array.isArray(redirectParam) ? redirectParam[0] : redirectParam;
  const followParam = query.followTag;
  const followTag = Array.isArray(followParam) ? followParam[0] : followParam;
  const { user } = await ensureSession();
  const resendAvailableAt = user.phoneNumber
    ? (await getActivationOTPResendAvailableAt(user.phoneNumber))?.toISOString()
    : undefined;
  return (
    <>
      <Header suffix="Demo" />
      <main className="mx-auto grid w-full max-w-4xl grow place-items-center px-4 pb-8">
        <div className="w-full overflow-hidden rounded-2xl shadow-xl">
          <ActivationPanel step="otp">
            <PhoneOTPForm
              redirect={redirect}
              followTag={followTag}
              resendAvailableAt={resendAvailableAt}
            />
          </ActivationPanel>
        </div>
      </main>
    </>
  );
}
