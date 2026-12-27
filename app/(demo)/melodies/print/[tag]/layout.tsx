import '@/app/globals.css';
import type { Metadata } from 'next';
import Head from 'next/head';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  title: 'Melodies for Meals | Receipt',
  description:
    'An online campaign such as a gala dinner can work with Postdonate. In this example, it’s a part of the table price going to support the KL Orchestra',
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
