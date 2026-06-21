'use client';

import { authClient } from '@/libraries/better-auth/client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function useTrackingSession() {
  const session = authClient.useSession();
  const { refetch } = session;
  const pathname = usePathname();

  useEffect(() => {
    refetch();
  }, [pathname, refetch]);

  useEffect(() => {
    if (!session.isPending && !session.data) {
      authClient.signIn.anonymous();
    }
  }, [session.isPending, session.data]);
  return session;
}
