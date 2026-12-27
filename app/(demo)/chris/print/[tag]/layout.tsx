import '@/app/globals.css';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
  title: 'Postdonate | Fun Run Receipt',
  description:
    'Postdonate allows you to partner with community and amateur fundraisers, without risking your brand reputation. Here, well-meaning Chris is organising a fun run for charity. He accepts donations, but is slow to forward them. No problem. Postdonate can recognise and deal with that, or any other anomaly',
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
