'use client';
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
