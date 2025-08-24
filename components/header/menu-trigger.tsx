'use client';
import { MenuDialogStateContext } from '@/components/header/context';
import { useContext } from 'react';

export default function MenuTrigger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [menuOpen, setMenuOpen] = useContext(MenuDialogStateContext) || [false, () => {}];
  return (
    <button type="button" className={className} onClick={() => setMenuOpen(!menuOpen)}>
      {children}
    </button>
  );
}
