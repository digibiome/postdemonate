'use client';
import { useState } from 'react';
import { authClient } from '@/libraries/globals';
import { AuthContext } from './context';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: sessionData } = authClient.useSession();
  const [session, setSession] = useState(sessionData);

  return (
    <AuthContext.Provider value={{ authData: session, setAuthData: setSession }}>
      {children}
    </AuthContext.Provider>
  );
}
