'use client';

import AccountLink from '@/components/activate/link';
import type { ReactNode } from 'react';

export default function ActivationTrigger({
  callback,
  children,
  className,
}: {
  callback?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AccountLink className={className} href="/activate?mode=signin" onClick={callback}>
      {children}
    </AccountLink>
  );
}
