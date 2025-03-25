'use client';
import dynamic from 'next/dynamic';

const TimeWarp = dynamic(() => import('@/components/shared/time-warp'), { ssr: false });

export default function Time({ className, text }: { className?: string; text: Date | string }) {
  return (
    <time
      className={`${className} relative inline-grid grid-cols-[auto_1fr] gap-[1em] font-semibold`}
      dateTime=""
    >
      <span className="size-[0.5em] self-center rounded-full bg-stone-800 outline-[0.25px] outline-offset-2"></span>
      <span className="first-letter:uppercase">
        <TimeWarp text={text} />
      </span>
      <span className="absolute col-[1/2] row-[1/2] -m-2 aspect-square w-full place-self-center rounded-full border outline-[0.25px] outline-offset-8 outline-stone-300"></span>
    </time>
  );
}
