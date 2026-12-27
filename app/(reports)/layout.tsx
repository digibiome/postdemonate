import '@/app/globals.css';
import Provider from '@/components/reports/provider';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  title: 'Postdonate | Donation tracking & audit',
  description: 'Postdonate: Donation tracking and audit',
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
      <body
        className={`${WorkSansType.className} bg-page text-ink mx-auto flex min-h-lvh w-full max-w-3xl flex-col leading-none tabular-nums antialiased`}
      >
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
