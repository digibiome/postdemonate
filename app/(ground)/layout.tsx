import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  title: 'Staff controls | Postdonate',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${WorkSansType.className} bg-page text-ink mx-auto grid min-h-lvh max-w-3xl content-start gap-8 p-5 leading-snug antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
