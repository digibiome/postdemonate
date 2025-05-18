'use client';
import { createContext, Dispatch, SetStateAction } from 'react';
export const FollowContext = createContext(
  {} as {
    following: boolean;
    setFollowing: Dispatch<SetStateAction<boolean>>;
  },
);
