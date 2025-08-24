import { createContext, type Dispatch } from 'react';

export const AuthDialogStateContext = createContext(
  undefined as [boolean, Dispatch<boolean>] | undefined,
);
export type AuthForm = {
  step: [number, Dispatch<number>];
  phoneNumber: [string, Dispatch<string>];
};
export const AuthFormContext = createContext(undefined as AuthForm | undefined);
