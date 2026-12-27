'use client';

import { signOut } from '@/components/notifications/sign-out';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

type Props = { to?: string; className?: string };

export default function SignOut({ to = '/', className }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          router.push(to);
          router.refresh();
        })
      }
    >
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
