'use client';
import { useContext } from 'react';
import { AuthDialogStateContext } from '@/components/auth/functions';

export default function AuthDialogTrigger({
  callback,
  className,
  children,
}: {
  callback?: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [, setDialogState] = useContext(AuthDialogStateContext) || [false, () => {}];
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        callback?.();
        setDialogState(true);
      }}
    >
      {children}
    </button>
  );
}
