import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
  title: 'Postdonate | Donation tracking & audit',
  description: 'Postdonate: Donation tracking and audit',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html className="scroll-smooth" lang="en">
      <body
        className={`${WorkSansType.className} bg-page text-ink relative grid h-lvh grid-cols-2 grid-rows-[auto_1fr] gap-x-12 overflow-hidden text-[0.9375rem] leading-tight tracking-[-0.04em] antialiased lg:px-6 lg:py-6`}
      >
        {children}
      </body>
    </html>
  );
}
