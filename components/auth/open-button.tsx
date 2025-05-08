'use client';
import Forward from '@/libraries/graphics/forward';
import { authClient } from '@/libraries/globals';
import Link from 'next/link';

export function OpenAuthDialogButton() {
  const { data: sessionData } = authClient.useSession();
  return sessionData ? (
    <Link
      className="px-[1em] py-[0.5em] leading-[-0.5] tracking-tight lg:order-last lg:flex lg:items-center lg:px-4"
      href="/account"
    >
      Account
    </Link>
  ) : (
    <button
      className="py-[0.5em] text-sm text-stone-500 lg:order-last lg:px-4"
      onClick={() => {
        const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
        if (authDialog) {
          authDialog.showModal();
        }
      }}
    >
      Login
      <Forward className="mb-[0.15em] inline-block size-[0.75em] align-middle" />
    </button>
  );
}
