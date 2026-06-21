'use client';
import PhoneOTPForm from '@/components/activate/otp';
import { useModalDialog } from '@/components/shared/dialog';
import { useDialogNavigation } from '@/components/shared/dialog/handler';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <OTPModal />
    </Suspense>
  );
}

function OTPModal() {
  const dialogRef = useModalDialog();
  const { handleBackdropClick, handleCancel } = useDialogNavigation();
  const redirect = useSearchParams().get('redirect') || undefined;

  return (
    <dialog onCancel={handleCancel} onClick={handleBackdropClick} ref={dialogRef}>
      <PhoneOTPForm redirect={redirect} intercepted />
    </dialog>
  );
}
