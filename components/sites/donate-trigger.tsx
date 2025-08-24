'use client';
import { ReactNode } from 'react';

export default function DonateTrigger({
  children,
  className,
  value,
}: {
  children: ReactNode;
  className?: string;
  value: number;
}) {
  return (
    <button name="amount" type="submit" value={value} className={className}>
      {children}
    </button>
  );
}
