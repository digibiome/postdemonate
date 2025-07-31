'use client';
import { useContext } from 'react';
import AuthContext from '@/components/auth/context';

export default function AuthDialogTrigger({
  callback,
  className,
  children,
}: {
  callback?: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const dialogRef = useContext(AuthContext);
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        callback?.();
        dialogRef?.current?.showModal();
      }}
    >
      {children}
    </button>
  );
}
