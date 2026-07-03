'use client';
import Map from '@/components/graphics/map';
import { PopoverContext } from '@/components/reports/context';
import clsx from 'clsx';
import { useContext } from 'react';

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
      <Map className="size-[1.25em] shrink-0" />
      <span className="xs:not-sr-only sr-only">Start Guide</span>
    </button>
  ) : (
    <button className={className} type="button" onClick={() => setCurrent('start')}>
      Dismiss
    </button>
  );
}
