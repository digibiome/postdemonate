'use client';
import { useEffect, useState } from 'react';
import { authClient, Session } from '@/libraries/globals';
import { AuthContext } from './context';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState(null as Session | null);
  const { data: sessionData } = authClient.useSession();
  useEffect(() => {
    setSession(sessionData);
  }, [session, sessionData]);
  return (
    <AuthContext.Provider value={{ authData: session, setAuthData: setSession }}>
      {children}
    </AuthContext.Provider>
  );
}
