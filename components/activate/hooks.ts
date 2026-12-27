'use client';
import { parseAccountQuery } from '@/components/activate/utilities';
import type { ActionState } from '@/domain/types';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLayoutEffect } from 'react';

/**
 * From the address, not the page's `searchParams`: the server does not render again when only the
 * query changes (see `AccountLink`).
 */
export function useAccountQuery() {
  const query = useSearchParams();
  return parseAccountQuery({
    mode: query.get('mode') ?? undefined,
    redirect: query.get('redirect') ?? undefined,
  });
}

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
