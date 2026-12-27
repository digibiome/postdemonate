import '@/app/globals.css';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
  title: 'Melodies for Meals | Receipt',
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
      <body>{children}</body>
    </html>
  );
}
