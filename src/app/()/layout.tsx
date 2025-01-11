import type { Metadata } from 'next';
import { Work_Sans } from 'next/font/google';
import '../globals.css';
import DonaidSmall from '../assets/common/donaidSmall';
import Link from 'next/link';
import Nav from '../components/client/nav';
import Hamburger from '../assets/common/hamburger';

const WorkSans = Work_Sans({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'DonAid | Donation tracking & audit',
  description: 'Donaid: Donation tracking and audit',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${WorkSans.className} bg-stone-200 text-stone-800 antialiased`}>
        <header className="flex justify-between border-b-[0.5px] border-b-stone-400">
          <p className="inline-flex">
            <Link
              href={`${process.env.HOMEPAGE_URL}`}
              className="py-[0.5em] ps-[1em] font-bold tracking-[-0.5] text-blue-700"
            >
              <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
              DonAid
            </Link>
            <Link className="ms-[0.2em] py-[0.5em] pe-[1em]" href="/">
              Play
            </Link>
          </p>
          <a className="px-4 py-2 lg:hidden" href="#menu">
            <Hamburger className="size-6" />
          </a>
          <Nav />
        </header>
        {children}
        <footer className="border-t border-t-stone-300">
          <p className="inline-flex">
            <Link
              href={`${process.env.HOMEPAGE_URL}`}
              className="py-[0.5em] ps-[1em] font-bold tracking-[-0.5] text-blue-700"
            >
              <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
              DonAid
            </Link>
            <Link className="ms-[0.2em] py-[0.5em] pe-[1em]" href="/">
              Donation tracking & audit
            </Link>
          </p>
          <p className="flex justify-between px-4 pb-6 text-xs">
            © Interum Ltd <a href={`${process.env.HOMEPAGE_URL}/terms`}>Terms & conditions</a>
          </p>
        </footer>
      </body>
    </html>
  );
}
