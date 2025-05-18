'use client';
import { useState } from 'react';
import { FollowContext } from './context';

export default function FollowProvider({ children }: { children: React.ReactNode }) {
  const [following, setFollowing] = useState(false);
  return (
    <FollowContext.Provider value={{ following, setFollowing }}>{children}</FollowContext.Provider>
  );
}
