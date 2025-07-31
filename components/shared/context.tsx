'use client';
import { useRef, useState } from 'react';
import MenuSidebarContext from '@/components/header/context';
import AuthContext from '@/components/auth/context';

export default function Context({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const [menuSidebar, setMenuSidebar] = useState(false);
  return (
    <AuthContext.Provider value={dialog}>
      <MenuSidebarContext.Provider value={[menuSidebar, setMenuSidebar]}>
        {children}
      </MenuSidebarContext.Provider>
    </AuthContext.Provider>
  );
}
