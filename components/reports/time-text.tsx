'use client';
import dynamic from 'next/dynamic';
const TimeMeridiem = dynamic(() => import('@/components/reports/time-meridiem'), { ssr: false });

export default function TimeText({ className, text }: { className?: string; text: string }) {
  return (
    <span className={className}>
      <TimeMeridiem text={text} />
    </span>
  );
}
