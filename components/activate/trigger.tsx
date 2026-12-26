'use client';

import Link from 'next/link';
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
    <Link className={className} href="/activate?mode=signin" onClick={callback}>
      {children}
    </Link>
  );
}
