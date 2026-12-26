'use client';

import AccountForm, { type AccountFormProps } from '@/components/activate';
import ActivationPanel from '@/components/activate/panel';
import ResponsiveOverlay from '@/components/shared/responsive-overlay';
import { useRouter } from 'next/navigation';

export default function ActivationModal({ mode, redirect }: AccountFormProps) {
  const router = useRouter();

  return (
    <ResponsiveOverlay
      open
      onOpenChange={(open) => {
        if (!open) router.back();
      }}
      title={mode === 'create' ? 'Create account' : 'Sign in'}
      className="overflow-hidden"
      hideHeader
      desktopClassName="sm:w-[36rem] sm:rounded-lg"
      mobileClassName="rounded-none shadow-none"
    >
      <ActivationPanel mode={mode}>
        <AccountForm key={mode} mode={mode} redirect={redirect} />
      </ActivationPanel>
    </ResponsiveOverlay>
  );
}
