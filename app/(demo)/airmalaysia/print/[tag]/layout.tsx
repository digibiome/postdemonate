import '@/app/globals.css';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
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
      <body>{children}</body>
    </html>
  );
}
