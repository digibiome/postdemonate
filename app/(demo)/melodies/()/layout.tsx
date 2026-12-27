import '@/app/globals.css';
import { WorkSansType } from '@/libraries/google-fonts';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
  title: 'Melodies for Meals | Checkout',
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
      <body
        className={`${WorkSansType.className} bg-page text-ink grid min-h-lvh grid-cols-1 text-[0.9375rem] leading-tight tracking-[-0.04em] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
