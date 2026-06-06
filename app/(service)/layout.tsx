import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'DonAid | Donation tracking & audit',
  description: 'Donaid: Donation tracking and audit',
};

export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: ReactNode;
  modal: ReactNode;
}>) {
  return (
    <html className="scroll-smooth" lang="en">
      <Head>
        <meta name="apple-mobile-web-app-title" content="DonAid" />
      </Head>
      <body
        className={`${WorkSansType.className} relative grid min-h-lvh bg-stone-200 text-[0.9375rem] leading-tight tracking-[-0.04em] text-stone-700 antialiased lg:px-6 lg:py-6`}
      >
        {children}
        {modal}
      </body>
    </html>
  );
}
