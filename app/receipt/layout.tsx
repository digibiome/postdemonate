import '@/app/globals.css';
import type { Metadata } from 'next';
import Head from 'next/head';
import { Suspense } from 'react';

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
      <body className="grid grid-cols-1 antialiased print:m-0">
        <Suspense>{children}</Suspense>
      </body>
    </html>
  );
}
