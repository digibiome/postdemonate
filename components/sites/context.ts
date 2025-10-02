'use client';
import { createContext, type Dispatch, type RefObject } from 'react';

export const SiteDialogStateContext = createContext(
  undefined as [boolean, Dispatch<boolean>] | undefined,
);
export const SitePanelActiveStateContext = createContext(
  undefined as [boolean, Dispatch<boolean>] | undefined,
);
export const CurrentSiteContext = createContext(
  undefined as [number, Dispatch<number>] | undefined,
);
export const SiteImagesContext = createContext([] as RefObject<HTMLPictureElement | null>[]);
export const SiteDrawersContext = createContext([] as RefObject<HTMLElement | null>[]);
