import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';
import type { ReactNode } from 'react';

export { viewport } from '@/libraries/viewport';

// Service routes depend on request-scoped Cloudflare bindings and cannot be prerendered.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Postdonate | Donation tracking & audit',
  description: 'Postdonate: Donation tracking and audit',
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
        <meta name="apple-mobile-web-app-title" content="Postdonate" />
      </Head>
      <body
        className={`${WorkSansType.className} bg-page text-ink flex min-h-lvh flex-col text-[0.9375rem] leading-tight tracking-[-0.04em] antialiased`}
      >
        {children}
        {modal}
      </body>
    </html>
  );
}
