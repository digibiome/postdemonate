'use client';
import { useContext } from 'react';
import { PopoverContext } from '@/components/reports/context';

export default function Start() {
  const context = useContext(PopoverContext);
  if (!context) {
    return;
  }
  const [current, setCurrent] = context;
  return (
    current === 'start' && (
      <button
        className="rounded-xl bg-stone-700 p-4 text-stone-300"
        type="button"
        onClick={() => setCurrent('report')}
      >
        Start Guide
      </button>
    )
  );
}
