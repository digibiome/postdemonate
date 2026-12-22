import '@/app/globals.css';
import type { Metadata } from 'next';
import Head from 'next/head';

export const metadata: Metadata = {
  title: 'Besco | Receipt',
  description:
    'A cause-related marketing campaign works hand-in-hand with PostDonate donation tracking',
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
      <body>{children}</body>
    </html>
  );
}
