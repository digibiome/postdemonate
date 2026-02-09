import AuthDialogTrigger from '@/components/auth/dialog-trigger';
import Forward from '@/components/graphics/forward';
import MenuTrigger from '@/components/header/menu-trigger';
import type { Session } from '@/libraries/better-auth/client';

export default function Header({ session }: { session: Session | null }) {
  return (
    <header className="grid">
      <hgroup className="border-y-[0.5px] border-y-stone-300 py-2 ps-4 leading-tight lg:flex lg:items-center lg:gap-x-2 lg:border-y-0">
        <h1>Tracking</h1>
        {session?.tracking && (
          <p className="text-stone-500">
            {session.tracking.length} donation{session.tracking.length > 1 && 's'}
          </p>
        )}
      </hgroup>
      {session ? (
        <MenuTrigger className="col-2 border-y-[0.5px] border-y-stone-300 py-1 pe-6 text-end">
          {session.user.name}
          <Forward className="inline-block size-3 align-middle" />
        </MenuTrigger>
      ) : (
        <AuthDialogTrigger className="col-2 border-y-[0.5px] border-y-stone-300 py-1 pe-6 text-end">
          Reactivate account <Forward className="inline-block size-3 align-middle" />
        </AuthDialogTrigger>
      )}
    </header>
  );
}
