'use client';
import MenuSidebarContext from '@/components/header/context';
import { useContext } from 'react';

export default function MenuTrigger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [menuOpen, setMenuOpen] = useContext(MenuSidebarContext) || [false, () => {}];
  return (
    <button type="button" className={className} onClick={() => setMenuOpen(!menuOpen)}>
      {children}
    </button>
  );
}
