import { AuthDialogContextValue } from '@/components/auth/types';
import { createStrictContext } from '@/components/shared/functions';
import { createContext, useContext, type Dispatch } from 'react';

export const [useAuthDialog, AuthDialogProvider] = createStrictContext<AuthDialogContextValue>();
export const AuthDialogStateContext = createContext<[boolean, Dispatch<boolean>]>(null!);

export type AuthForm = {
  step: [number, Dispatch<number>];
  phoneNumber: [string, Dispatch<string>];
};
export const AuthFormContext = createContext<AuthForm>(null!);
