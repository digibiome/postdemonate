'use client';

import ActivationForm from '@/components/activate';
import PhoneOTPForm from '@/components/activate/otp';
import ActivationPanel from '@/components/activate/panel';
import ResponsiveOverlay from '@/components/shared/responsive-overlay';
import { useRouter } from 'next/navigation';

export default function ActivationModal({
  step,
  redirect,
  followTag,
  resendAvailableAt,
}: {
  step: 'activate' | 'otp';
  redirect?: string;
  followTag?: string;
  resendAvailableAt?: string;
}) {
  const router = useRouter();

  return (
    <ResponsiveOverlay
      open
      onOpenChange={(open) => {
        if (!open) router.back();
      }}
      title={step === 'activate' ? 'Activate account' : 'Verify OTP'}
      className="overflow-hidden"
      hideHeader
      desktopClassName="sm:w-[36rem] sm:rounded-lg"
      mobileClassName="rounded-none shadow-none"
    >
      <ActivationPanel step={step}>
        {step === 'activate' ? (
          <ActivationForm redirect={redirect} followTag={followTag} intercepted />
        ) : (
          <PhoneOTPForm
            redirect={redirect}
            followTag={followTag}
            intercepted
            resendAvailableAt={resendAvailableAt}
          />
        )}
      </ActivationPanel>
    </ResponsiveOverlay>
  );
}
