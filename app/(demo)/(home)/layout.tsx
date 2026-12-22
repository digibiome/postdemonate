import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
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
      <Head>
        <meta name="apple-mobile-web-app-title" content="Postdonate" />
      </Head>
      <body
        className={`${WorkSansType.className} relative grid h-lvh grid-cols-2 grid-rows-[auto_1fr] gap-x-12 overflow-hidden bg-stone-200 text-[0.9375rem] leading-tight tracking-[-0.04em] text-stone-700 antialiased lg:px-6 lg:py-6`}
      >
        {children}
      </body>
    </html>
  );
}
