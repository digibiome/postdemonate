import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';

export const metadata: Metadata = {
  title: 'Melodies for Meals | Checkout',
  description:
    'An online campaign such as a gala dinner can work with PostDonate. In this example, it’s a part of the table price going to support the KL Orchestra',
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
        className={`${WorkSansType.className} grid min-h-lvh grid-cols-1 bg-stone-200 text-[0.9375rem] leading-tight tracking-[-0.04em] text-stone-700 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
