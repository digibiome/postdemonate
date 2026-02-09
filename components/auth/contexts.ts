import { DialogContextValue } from '@/components/auth/types';
import { createContext, type Dispatch } from 'react';

export const dialogContext = createContext<DialogContextValue>(null);

export type AuthForm = {
  step: [number, Dispatch<number>];
  phoneNumber: [string, Dispatch<string>];
};
export const AuthFormContext = createContext<AuthForm>(null!);
