'use client';
import { type Donation } from '@/services/reporting/types';
import { createContext, type Dispatch, type RefObject } from 'react';
export const PopoverContext = createContext(
  null as [string, Dispatch<React.SetStateAction<string>>] | null,
);
export const HighlightContext = createContext(
  undefined as RefObject<HTMLTableRowElement | null> | undefined,
);
export const SummaryContext = createContext(
  undefined as RefObject<HTMLDialogElement | null> | undefined,
);
export const DonationContext = createContext(
  undefined as [Donation | null, (payload: FormData) => void, boolean] | undefined,
);
export const DonationDialogContext = createContext(
  undefined as [boolean, Dispatch<React.SetStateAction<boolean>>] | undefined,
);
