'use client';

import AccountForm, { type AccountFormProps } from '@/components/activate';
import ActivationPanel from '@/components/activate/panel';
import { accountTitle } from '@/components/activate/utilities';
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
      title={accountTitle(mode)}
      className="overflow-hidden"
      hideHeader
      desktopClassName="sm:w-[36rem] sm:rounded-lg"
      mobileClassName="rounded-none shadow-none"
    >
      <ActivationPanel title={accountTitle(mode)}>
        <AccountForm key={mode} mode={mode} redirect={redirect} />
      </ActivationPanel>
    </ResponsiveOverlay>
  );
}
