import type { Metadata } from 'next';
import { NunitoType, WorkSansType } from '@/libraries/fonts';
import '@/app/globals.css';
import Head from 'next/head';
import Image from 'next/image';
import DonaidSmall from '@/components/graphics/donaidSmall';
import clsx from 'clsx';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Run & Rise | Casual Fundraising',
  description: 'Demo of casual fundraising through DonAid',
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
        className={`${NunitoType.className} relative flex h-screen flex-col bg-stone-200 px-6 text-stone-800 antialiased print:bg-transparent print:text-current`}
      >
        <Image
          className="absolute inset-x-0 top-0 -z-10 h-[75vh] w-full brightness-50"
          alt=""
          width={1080}
          height={720}
          src="/assets/donaid/runrise-start.jpg"
        />
        <header>
          <Link
            className={clsx('block py-4 text-center text-white', WorkSansType.className)}
            href="/"
          >
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline [&_*]:fill-current" />{' '}
            <span className="font-bold tracking-[-0.5]">DonAid</span> Casual Fundraising
          </Link>
        </header>
        {children}
      </body>
    </html>
  );
}
