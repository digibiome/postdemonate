import '@/app/globals.css';
import type { Metadata } from 'next';
import Head from 'next/head';

export const metadata: Metadata = {
  title: 'PostDonate | Fun Run Receipt',
  description:
    'PostDonate Verify allows you to partner with community and amateur fundraisers, without risking your brand reputation. Here, well-meaning Chris is organising a fun run for charity. He accepts donations, but is slow to forward them. No problem. PostDonate Verify can recognise and deal with that, or any other anomaly',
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
