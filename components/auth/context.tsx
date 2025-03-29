'use client';
import { Session } from '@/libraries/globals';
import { createContext, Dispatch, SetStateAction } from 'react';

const authValue = {} as {
  authData: Session | null;
  setAuthData: Dispatch<SetStateAction<Session | null>>;
};

export const AuthContext = createContext(authValue);
