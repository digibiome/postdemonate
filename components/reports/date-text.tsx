'use client';
import dynamic from 'next/dynamic';
const Datelone = dynamic(() => import('@/components/reports/datelone'), { ssr: false });

export default function DateText({ className, text }: { className?: string; text: string }) {
  return (
    <span className={className}>
      <Datelone text={text} />
    </span>
  );
}
