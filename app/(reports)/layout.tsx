import '@/app/globals.css';
import Provider from '@/components/reports/provider';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';

export const metadata: Metadata = {
  title: 'PostDonate | Donation tracking & audit',
  description: 'PostDonate: Donation tracking and audit',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html className="scroll-smooth" lang="en">
      <Head>
        <meta name="apple-mobile-web-app-title" content="PostDonate" />
      </Head>
      <body
        className={`${WorkSansType.className} mx-auto flex min-h-lvh w-full max-w-3xl flex-col bg-stone-200 leading-none text-stone-700 tabular-nums antialiased`}
      >
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
