import '@/app/globals.css';
import AuthDialog from '@/components/auth/dialog';
import DonaidSmall from '@/components/graphics/donaidSmall';
import BaseHeader from '@/components/header/base';
import SharedContextProvider from '@/components/shared/context';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'DonAid | Donation tracking & audit',
  description: 'Donaid: Donation tracking and audit',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html className="scroll-smooth" lang="en">
      <Head>
        <meta name="apple-mobile-web-app-title" content="DonAid" />
      </Head>
      <body
        className={`${WorkSansType.className} grid min-h-lvh grid-cols-1 grid-rows-[auto_1fr_auto] bg-stone-200 text-[0.9375rem] leading-[1.25] tracking-[-0.04em] text-stone-700 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
