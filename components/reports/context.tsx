'use client';
import { createContext, Dispatch, useState } from 'react';
export const PopoverContext = createContext(
  null as [string, Dispatch<React.SetStateAction<string>>] | null,
);
export default function Context({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState('start');
  return (
    <PopoverContext.Provider value={[current, setCurrent]}>{children}</PopoverContext.Provider>
  );
}
