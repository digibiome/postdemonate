'use client';
import dynamic from 'next/dynamic';

const TimeWarp = dynamic(() => import('@/components/tracking/time-warp'), { ssr: false });

export default function Timid({ className, text }: { className?: string; text: Date | string }) {
  return (
    <time className={className}>
      <TimeWarp text={text} className="first-letter:uppercase" />
    </time>
  );
}
