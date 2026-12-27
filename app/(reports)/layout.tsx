import '@/app/globals.css';
import Provider from '@/components/reports/provider';
import { WorkSansType } from '@/libraries/google-fonts';
import { appleWebApp } from '@/libraries/home-screen';
import type { Metadata } from 'next';

export { viewport } from '@/libraries/viewport';

export const metadata: Metadata = {
  appleWebApp,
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
      <body
        className={`${WorkSansType.className} bg-page text-ink mx-auto flex min-h-lvh w-full max-w-3xl flex-col leading-none tabular-nums antialiased`}
      >
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
