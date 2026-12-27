import '@/app/globals.css';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
  title: 'McGyver | Receipt',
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
      <body>{children}</body>
    </html>
  );
}
