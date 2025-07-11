'use client';
import { useContext } from 'react';
import { SummaryContext } from './context';

export default function SummaryButton({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const summary = useContext(SummaryContext);
  return (
    <button type="button" className={className} onClick={() => summary?.current?.showModal()}>
      {children}
    </button>
  );
}
