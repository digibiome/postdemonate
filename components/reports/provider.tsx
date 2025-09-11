'use client';
import { HighlightContext, PopoverContext, SummaryContext } from '@/components/reports/context';
import { useRef, useState } from 'react';
export default function Provider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState('start');
  const highlight = useRef<HTMLTableRowElement | null>(null);
  const summary = useRef<HTMLDialogElement | null>(null);
  return (
    <PopoverContext.Provider value={[current, setCurrent]}>
      <HighlightContext.Provider value={highlight}>
        <SummaryContext.Provider value={summary}>{children}</SummaryContext.Provider>
      </HighlightContext.Provider>
    </PopoverContext.Provider>
  );
}
