'use client';
import dynamic from 'next/dynamic';
const TimeMeridiem = dynamic(() => import('@/components/reports/time-meridiem'), { ssr: false });

export default function TimeText({ className, date }: { className?: string; date: Date }) {
  return (
    <span className={className}>
      <TimeMeridiem date={date} />
    </span>
  );
}
