'use client';
import { createContext, type Dispatch } from 'react';

export const MenuDialogStateContext = createContext(
  undefined as [boolean, Dispatch<boolean>] | undefined,
);
