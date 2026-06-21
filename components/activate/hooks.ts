'use client';
import type { ActionState } from '@/domain/types';
import { useRouter } from 'next/navigation';
import { useLayoutEffect } from 'react';

export function useActionRedirect(status: ActionState | undefined, intercepted: boolean) {
  const router = useRouter();

  useLayoutEffect(() => {
    if (!status || !('redirectTo' in status)) return;

    if (intercepted) {
      router.push(status.redirectTo);
    } else {
      window.location.assign(status.redirectTo);
    }
  }, [intercepted, router, status]);
}
