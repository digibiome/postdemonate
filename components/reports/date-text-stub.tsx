'use client';
import dynamic from 'next/dynamic';
const Datelone = dynamic(() => import('@/components/reports/datelone-stub'), { ssr: false });

export default function DateText({ className, date }: { className?: string; date: Date }) {
  return (
    <span className={className}>
      <Datelone date={date} />
    </span>
  );
}
