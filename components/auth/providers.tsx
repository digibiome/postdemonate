import { useState, type ReactNode } from 'react';
import { AuthDialogProvider } from '@/components/auth/contexts';
import AuthDialog from '@/components/auth/dialog';

export function AuthDialogStateProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <AuthDialogProvider
      value={{
        open,
        openDialog: () => setOpen(true),
        closeDialog: () => setOpen(false),
      }}
    >
      {children}
      <AuthDialog />
    </AuthDialogProvider>
  );
}
