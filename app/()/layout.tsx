import type { Metadata } from 'next';
import { WorkSansType } from '@/libraries/fonts';
import '@/app/globals.css';
import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import Nav from '@/components/shared/nav';
import Head from 'next/head';
import AuthDialog from '@/components/auth/dialog';
import ContextProvider from '@/components/shared/context';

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
        className={`${WorkSansType.className} grid min-h-lvh grid-cols-1 grid-rows-[auto_1fr_auto] bg-stone-200 text-stone-800 antialiased`}
      >
        <ContextProvider>
          <header className="flex px-4 py-1 text-stone-500 lg:px-14">
            <p className="me-auto inline-flex lg:text-lg">
              <Link
                href={`${process.env.NEXT_PUBLIC_HOME_URL}`}
                className="py-[0.5em] font-bold tracking-[-0.5] text-blue-700"
              >
                <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
                DonAid
              </Link>
              <Link className="ms-[0.2em] py-[0.5em] pe-[1em]" href="/">
                Demo
              </Link>
            </p>

            <Nav />
          </header>
          {children}
          <AuthDialog />
          <footer className="border-t border-t-stone-300 px-4 lg:px-14">
            <p className="inline-flex">
              <Link href={`${process.env.NEXT_PUBLIC_HOME_URL}`} className="py-2">
                <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
                <span className="px-1 font-bold tracking-[-0.5] text-blue-700">DonAid</span>
                <span>Donation tracking & audit</span>
              </Link>
            </p>
            <p className="flex justify-between pb-2 text-xs">
              © Interum Ltd{' '}
              <a href={`${process.env.NEXT_PUBLIC_HOME_URL}/terms`}>Terms & conditions</a>
            </p>
          </footer>
        </ContextProvider>
      </body>
    </html>
  );
}
