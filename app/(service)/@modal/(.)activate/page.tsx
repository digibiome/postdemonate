'use client';
import PhoneActivationForm from '@/components/activate';
import { useModalDialog } from '@/components/shared/dialog';
import { useDialogNavigation } from '@/components/shared/dialog/handler';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ActivationModal />
    </Suspense>
  );
}

function ActivationModal() {
  const dialogRef = useModalDialog();
  const { handleBackdropClick, handleCancel } = useDialogNavigation();
  const redirect = useSearchParams().get('redirect') || undefined;

  return (
    <dialog onCancel={handleCancel} onClick={handleBackdropClick} ref={dialogRef}>
      <PhoneActivationForm redirect={redirect} intercepted />
    </dialog>
  );
}
