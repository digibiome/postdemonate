import '@/app/globals.css';
import type { Metadata } from 'next';
import Head from 'next/head';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  title: 'AirMalaysia | Receipt',
  description:
    'Your supporters can donate more than just money. They can donate store card points, in-game currencies, and other things of value. Here we show how airmiles can be donated',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html className="scroll-smooth" lang="en">
      <Head>
        <meta name="apple-mobile-web-app-title" content="Postdonate" />
      </Head>
      <body>{children}</body>
    </html>
  );
}
