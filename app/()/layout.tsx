import type { Metadata } from 'next';
import { WorkSansType } from '@/libraries/fonts';
import '@/app/globals.css';
import DonaidSmall from '@/libraries/graphics/donaidSmall';
import Link from 'next/link';
import Nav from '@/components/shared/nav';
import Hamburger from '@/libraries/graphics/hamburger';
import Forward from '@/libraries/graphics/forward';
import Head from 'next/head';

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
        <header className="flex border-b-[0.5px] border-b-stone-400">
          <p className="me-auto inline-flex">
            <Link
              href={`${process.env.HOME_URL}`}
              className="py-[0.5em] ps-[1em] font-bold tracking-[-0.5] text-blue-700"
            >
              <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
              DonAid
            </Link>
            <Link className="ms-[0.2em] py-[0.5em] pe-[1em]" href="/">
              Demo
            </Link>
          </p>
          <Link className="py-[0.5em] text-stone-500" href="/login">
            <span className="text-sm">Login</span>
            <Forward className="mb-[0.15em] inline-block size-[0.75em] align-middle" />
          </Link>
          <a className="px-4 py-2 lg:hidden" href="#menu">
            <Hamburger className="size-6" />
          </a>
          <Nav />
        </header>
        {children}
        <footer className="border-t border-t-stone-300">
          <p className="inline-flex">
            <Link
              href={`${process.env.HOMEPAGE_URL}`}
              className="py-[0.5em] ps-[1em] font-bold tracking-[-0.5] text-blue-700"
            >
              <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
              DonAid
            </Link>
            <Link className="ms-[0.2em] py-[0.5em] pe-[1em]" href="/">
              Donation tracking & audit
            </Link>
          </p>
          <p className="flex justify-between px-4 pb-2 text-xs">
            © Interum Ltd <a href={`${process.env.HOMEPAGE_URL}/terms`}>Terms & conditions</a>
          </p>
        </footer>
      </body>
    </html>
  );
}
