'use client';
import { useContext } from 'react';
import { AckContext } from './context';

export default function Start() {
  const context = useContext(AckContext);
  if (!context) {
    return;
  }
  const [current, setCurrent] = context;
  return (
    <aside className="sticky bottom-4 grid justify-end">
      {current === 'start' && (
        <button
          className="rounded-xl bg-stone-700 p-4 text-stone-300"
          type="button"
          onClick={() => setCurrent('report')}
        >
          Start Guide
        </button>
      )}
    </aside>
  );
}
