'use client';
import { authClient } from '@/libraries/globals';
import MenuTrigger from '@/components/header/menu-trigger';
import Forward from '@/components/graphics/forward';
import AuthDialogTrigger from '@/components/auth/dialog-trigger';
import { TrackerDonation } from '@/services/tracking';

export default function Header({ tracking }: { tracking?: TrackerDonation }) {
  const { data: sessionData } = authClient.useSession();
  return (
    <header className="grid">
      <hgroup className="border-y-[0.5px] border-y-stone-300 py-2 ps-4 leading-tight lg:flex lg:items-center lg:gap-x-2 lg:border-y-0">
        <h1>Tracking</h1>
        {tracking && (
          <p className="text-stone-500">
            {tracking.length} donation{tracking.length > 1 && 's'}
          </p>
        )}
      </hgroup>
      {sessionData ? (
        <MenuTrigger className="col-[2] border-y-[0.5px] border-y-stone-300 py-1 pe-6 text-end">
          {sessionData.user.name}
          <Forward className="inline-block size-3 align-middle" />
        </MenuTrigger>
      ) : (
        <AuthDialogTrigger className="col-[2] border-y-[0.5px] border-y-stone-300 py-1 pe-6 text-end">
          Reactivate account <Forward className="inline-block size-3 align-middle" />
        </AuthDialogTrigger>
      )}
    </header>
  );
}
