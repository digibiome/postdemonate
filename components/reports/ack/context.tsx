'use client';
import { createContext, Dispatch, useState } from 'react';
export const AckContext = createContext(
  null as [string, Dispatch<React.SetStateAction<string>>] | null,
);
export default function Context({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState('report');
  return <AckContext.Provider value={[current, setCurrent]}>{children}</AckContext.Provider>;
}
