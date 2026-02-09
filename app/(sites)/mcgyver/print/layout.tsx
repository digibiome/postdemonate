import '@/app/globals.css';
import type { Metadata } from 'next';
import Head from 'next/head';

export const metadata: Metadata = {
  title: 'DonAid | McGyver Receipt',
  description:
    'A straightforward OTC donation, where everything runs smoothly, as seen from the donor’s perspective',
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
      <body>{children}</body>
    </html>
  );
}
