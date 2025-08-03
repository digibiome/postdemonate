'use client';
import { Donation } from '@/services/donation';
import { createContext, useRef, useState, type Dispatch, type RefObject } from 'react';
export const PopoverContext = createContext(
  null as [string, Dispatch<React.SetStateAction<string>>] | null,
);
export const DonationStatusContext = createContext(
  undefined as RefObject<HTMLDialogElement | null> | undefined,
);
export const DonationContext = createContext([null, null] as [
  Donation | null,
  Dispatch<React.SetStateAction<Donation | null>> | null,
]);
export const HighlightContext = createContext(
  undefined as RefObject<HTMLTableRowElement | null> | undefined,
);
export const SummaryContext = createContext(
  undefined as RefObject<HTMLDialogElement | null> | undefined,
);
export default function Context({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState('start');
  const [tag, setTag] = useState(null as Donation | null);
  const donationStatus = useRef<HTMLDialogElement | null>(null);
  const highlight = useRef<HTMLTableRowElement | null>(null);
  const summary = useRef<HTMLDialogElement | null>(null);
  return (
    <PopoverContext.Provider value={[current, setCurrent]}>
      <DonationContext.Provider value={[tag, setTag]}>
        <DonationStatusContext.Provider value={donationStatus}>
          <HighlightContext.Provider value={highlight}>
            <SummaryContext.Provider value={summary}>{children}</SummaryContext.Provider>
          </HighlightContext.Provider>
        </DonationStatusContext.Provider>
      </DonationContext.Provider>
    </PopoverContext.Provider>
  );
}
