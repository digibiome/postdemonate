import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import '@/app/globals.css';
import Head from 'next/head';

const nunito = Nunito({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Besco | Cause Marketing',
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
        className={`${nunito.className} bg-stone-50 text-stone-800 antialiased print:bg-transparent print:text-current`}
      >
        {children}
      </body>
    </html>
  );
}
