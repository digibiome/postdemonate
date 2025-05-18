import type { Metadata } from 'next';
import { WorkSansType } from '@/libraries/fonts';
import '@/app/globals.css';
import Head from 'next/head';

export const metadata: Metadata = {
  title: 'Melodies for Meals | Fundraising Concert',
  description: 'Demo of over-the-counter donation through DonAid',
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
        className={`${WorkSansType.className} bg-stone-200 text-stone-800 antialiased print:bg-transparent print:text-current`}
      >
        {children}
      </body>
    </html>
  );
}
