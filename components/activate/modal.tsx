'use client';

import AccountForm from '@/components/activate';
import ActivationPanel from '@/components/activate/panel';
import { accountTitle, parseAccountQuery } from '@/components/activate/utilities';
import ResponsiveOverlay from '@/components/shared/responsive-overlay';
import { useRouter, useSearchParams } from 'next/navigation';

export default function ActivationModal() {
  const router = useRouter();
  // From the address, not the page's `searchParams`: under `next start`, the router does not
  // render an intercepted route again when only its query changes.
  const query = useSearchParams();
  const { mode, redirect } = parseAccountQuery({
    mode: query.get('mode') ?? undefined,
    redirect: query.get('redirect') ?? undefined,
  });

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
