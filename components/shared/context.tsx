'use client';
import { AuthDialogStateProvider } from '@/components/auth/providers';
import { DonationDialogStateContext } from '@/components/donations/context';
import { MenuDialogStateContext } from '@/components/header/context';
import {
  CurrentSiteContext,
  SiteDialogStateContext,
  SitePanelActiveStateContext,
  SiteDrawersContext,
  SiteImagesContext,
} from '@/components/sites/context';
import { useRef, useState, type RefObject } from 'react';

export default function Context({ children }: { children: React.ReactNode }) {
  const menuState = useState(false);
  const siteDialogState = useState(false);
  const sitePanelActiveState = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const donationDialogState = useState(false);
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
        <SitePanelActiveStateContext.Provider value={sitePanelActiveState}>
          <AuthDialogStateProvider>
            <DonationDialogStateContext.Provider value={donationDialogState}>
              <CurrentSiteContext.Provider value={currentSiteState}>
                <SiteDrawersContext.Provider value={SiteDrawers}>
                  <SiteImagesContext.Provider value={SiteImages}>
                    {children}
                  </SiteImagesContext.Provider>
                </SiteDrawersContext.Provider>
              </CurrentSiteContext.Provider>
            </DonationDialogStateContext.Provider>
          </AuthDialogStateProvider>
        </SitePanelActiveStateContext.Provider>
      </SiteDialogStateContext.Provider>
    </MenuDialogStateContext.Provider>
  );
}
