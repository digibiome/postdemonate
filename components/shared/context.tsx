'use client';
import { createContext, RefObject, useRef } from 'react';

export const AuthContext = createContext(
  undefined as RefObject<HTMLDialogElement | null> | undefined,
);
export default function Context({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  return <AuthContext.Provider value={dialog}>{children}</AuthContext.Provider>;
}
