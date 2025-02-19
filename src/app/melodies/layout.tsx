import type { Metadata } from 'next';
import { WorkSansType, CormorantType } from '../../assets/fonts';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Melodies for Meals | Fundraising Concert',
  description: 'Demo of over-the-counter donation through DonAid',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html className="scroll-smooth" lang="en">
      <body
        className={`${WorkSansType.className} bg-stone-200 text-stone-800 antialiased print:bg-transparent print:text-current`}
      >
        {children}
      </body>
    </html>
  );
}
