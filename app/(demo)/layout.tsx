import '@/app/globals.css';
import AuthDialog from '@/components/auth/dialog';
import DonaidSmall from '@/components/graphics/donaidSmall';
import BaseHeader from '@/components/header/base';
import SharedContextProvider from '@/components/shared/context';
import SiteDialog from '@/components/sites/dialog';
import { WorkSansType } from '@/libraries/fonts';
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
        className={`${WorkSansType.className} grid min-h-lvh grid-cols-1 grid-rows-[auto_1fr_auto] items-start bg-stone-200 text-[0.9375rem] leading-[1.25] tracking-[-0.04em] text-stone-700 antialiased`}
      >
        <SharedContextProvider>
          <BaseHeader />
          {children}
          <AuthDialog />
          <SiteDialog />
          <footer className="border-t border-t-stone-300 px-4 lg:px-14">
            <p className="inline-flex">
              <Link href={`${process.env.NEXT_PUBLIC_HOME_URL}`} className="py-2">
                <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
                <span className="px-1 font-bold tracking-[-0.5] text-blue-700">DonAid</span>
                <span>Donation tracking & audit</span>
              </Link>
            </p>
            <p className="flex justify-between pb-2 text-xs">
              © Interum (M) Sdn Bhd <a href={`/terms`}>Terms & conditions</a>
            </p>
          </footer>
        </SharedContextProvider>
      </body>
    </html>
  );
}
