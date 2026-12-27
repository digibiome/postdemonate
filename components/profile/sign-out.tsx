'use client';

import { signOut } from '@/components/notifications/sign-out';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

export default function SignOut() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          router.push('/');
          router.refresh();
        })
      }
    >
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
