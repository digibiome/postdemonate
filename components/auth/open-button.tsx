'use client';
import Forward from '@/libraries/graphics/forward';
// import { useContext } from 'react';
// import { AuthContext } from './context';
import { authClient } from '@/libraries/globals';

export function OpenAuthDialogButton() {
  const { data: sessionData } = authClient.useSession();
  // const { authData } = useContext(AuthContext);
  return (
    sessionData === null && (
      <button
        className="py-[0.5em] text-stone-500"
        onClick={() => {
          const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
          if (authDialog) {
            authDialog.showModal();
          }
        }}
      >
        <span className="text-sm">Login</span>
        <Forward className="mb-[0.15em] inline-block size-[0.75em] align-middle" />
      </button>
    )
  );
}
