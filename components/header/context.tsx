'use client';
import { createContext, Dispatch } from 'react';

const MenuSidebarContext = createContext(
  undefined as [boolean, Dispatch<React.SetStateAction<boolean>>] | undefined,
);
export default MenuSidebarContext;
