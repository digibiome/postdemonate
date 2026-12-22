import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';
import type { ReactNode } from 'react';

// Service routes depend on request-scoped Cloudflare bindings and cannot be prerendered.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'PostDonate | Donation tracking & audit',
  description: 'PostDonate: Donation tracking and audit',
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
        <meta name="apple-mobile-web-app-title" content="PostDonate" />
      </Head>
      <body
        className={`${WorkSansType.className} flex min-h-lvh flex-col bg-stone-200 text-[0.9375rem] leading-tight tracking-[-0.04em] text-stone-700 antialiased`}
      >
        {children}
        {modal}
      </body>
    </html>
  );
}
