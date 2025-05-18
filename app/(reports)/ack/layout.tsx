import type { Metadata } from 'next';
import { WorkSansType } from '@/libraries/fonts';
import '@/app/globals.css';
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
        className={`${WorkSansType.className} mx-auto grid min-h-lvh max-w-3xl grid-cols-1 grid-rows-[auto_auto_1fr_auto] bg-stone-200 leading-none text-stone-700 tabular-nums antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
