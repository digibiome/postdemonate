import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
  title: 'McGyver | Checkout',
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
      <body
        className={`${WorkSansType.className} bg-page text-ink grid min-h-lvh grid-cols-1 text-[0.9375rem] leading-tight tracking-[-0.04em] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
