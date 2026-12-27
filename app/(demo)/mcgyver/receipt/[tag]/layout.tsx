import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import type { Metadata } from 'next';
import Head from 'next/head';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  title: 'Postdonate | McGyver Receipt',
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
        <meta name="apple-mobile-web-app-title" content="Postdonate" />
      </Head>
      <body
        className={`${WorkSansType.className} grid min-h-lvh grid-cols-1 grid-rows-[auto_1fr] bg-black text-[0.9375rem] leading-tight tracking-[-0.04em] text-stone-200 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
