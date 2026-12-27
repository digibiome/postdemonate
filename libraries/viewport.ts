import type { Viewport } from 'next';

/** Tells the browser about dark mode before the stylesheet loads, so nothing flashes white. */
export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#000000' }],
};
