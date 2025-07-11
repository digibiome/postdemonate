'use client';
import { useContext } from 'react';
import { PopoverContext } from '@/components/reports/context';
import Map from '@/components/graphics/map';
import clsx from 'clsx';

export default function Start({ className }: { className?: string }) {
  const context = useContext(PopoverContext);
  if (!context) {
    return;
  }
  const [current, setCurrent] = context;
  return current === 'start' ? (
    <button
      className={clsx(className, 'inline-flex items-center gap-1')}
      type="button"
      onClick={() => {
        setCurrent('report');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    >
      <Map className="size-[1em] shrink-0" />
      <span className="xs:not-sr-only sr-only">Start Guide</span>
    </button>
  ) : (
    <button className={className} type="button" onClick={() => setCurrent('start')}>
      Dismiss
    </button>
  );
}
