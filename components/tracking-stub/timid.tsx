'use client';
import dynamic from 'next/dynamic';

const TimeWarp = dynamic(() => import('@/components/shared/time-warp'), { ssr: false });
export default function Timid({ className, date }: { className?: string; date: Date }) {
  return (
    <time className={`${className} first-letter:uppercase`}>
      <TimeWarp date={date} />
    </time>
  );
}
