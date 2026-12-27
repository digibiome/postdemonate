'use client';
import { parseAccountQuery } from '@/components/activate/utilities';
import type { ActionResult, Redirection } from '@/actions/result';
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

export function useActionRedirect(
  status: ActionResult<Redirection> | undefined,
  intercepted: boolean,
) {
  const router = useRouter();

  useLayoutEffect(() => {
    if (!status?.ok) return;
    const { redirectTo } = status.data;

    if (intercepted) {
      router.push(redirectTo);
    } else {
      window.location.assign(redirectTo);
    }
  }, [intercepted, router, status]);
}
