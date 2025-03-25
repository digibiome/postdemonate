'use client';
import dynamic from 'next/dynamic';

const TimeWarp = dynamic(() => import('@/components/shared/time-warp'), { ssr: false });

export default function Timid({ className, text }: { className?: string; text: Date | string }) {
  return (
    <time className={`${className} first-letter:uppercase`}>
      <TimeWarp text={text} />
    </time>
  );
}
