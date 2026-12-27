'use client';

import AccountPanel from '@/components/activate/account';
import { useAccountQuery } from '@/components/activate/hooks';
import { accountTitle } from '@/components/activate/utilities';
import ResponsiveOverlay from '@/components/shared/responsive-overlay';
import { useRouter } from 'next/navigation';

export default function ActivationModal() {
  const router = useRouter();
  const { mode } = useAccountQuery();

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
      <AccountPanel />
    </ResponsiveOverlay>
  );
}
