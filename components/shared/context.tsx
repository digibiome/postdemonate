'use client';
import { AuthDialogStateContext } from '@/components/auth/context';
import { MenuDialogStateContext } from '@/components/header/context';
import {
  CurrentSiteContext,
  SiteDialogStateContext,
  SiteDrawersContext,
} from '@/components/sites/context';
import { useRef, useState, type RefObject } from 'react';
import { SiteImagesContext } from '@/components/sites/context';

export default function Context({ children }: { children: React.ReactNode }) {
  const menuState = useState(false);
  const siteDialogState = useState(false);
  const authDialogState = useState(false);
  const currentSiteState = useState(0);
  const SiteImages: RefObject<HTMLPictureElement | null>[] = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ];
  const SiteDrawers: RefObject<HTMLElement | null>[] = [
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
    useRef(null),
  ];
  return (
    <MenuDialogStateContext.Provider value={menuState}>
      <SiteDialogStateContext.Provider value={siteDialogState}>
        <AuthDialogStateContext.Provider value={authDialogState}>
          <CurrentSiteContext.Provider value={currentSiteState}>
            <SiteDrawersContext.Provider value={SiteDrawers}>
              <SiteImagesContext.Provider value={SiteImages}>{children}</SiteImagesContext.Provider>
            </SiteDrawersContext.Provider>
          </CurrentSiteContext.Provider>
        </AuthDialogStateContext.Provider>
      </SiteDialogStateContext.Provider>
    </MenuDialogStateContext.Provider>
  );
}
