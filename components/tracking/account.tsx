'use client';
import { authClient } from '@/libraries/better-auth/client';
import Link from 'next/link';
import Forward from '../graphics/forward';
import clsx from 'clsx';

export default function Account({ className }: { className?: string }) {
  const { data: sessionData } = authClient.useSession();
  const ctaStyle = clsx('inline-flex items-center', className);
  return (
    <>
      {sessionData ? (
        <Link href="/account" className={ctaStyle}>
          {sessionData.user.phoneNumber} <Forward className="size-3" />
        </Link>
      ) : (
        <button
          className={ctaStyle}
          onClick={() => {
            const authDialog: HTMLDialogElement | null = document.querySelector('#auth-dialog');
            authDialog?.showModal();
          }}
        >
          Login <Forward className="size-3" />
        </button>
      )}
    </>
  );
}
