import { CormorantType } from '../../../sources/fonts';
import DonaidSmall from '../../../sources/graphics/donaidSmall';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${(await searchParams).tag}`;
  return (
    <main className="grid">
      <header className="grid grid-rows-[auto_auto_1fr] text-center">
        <Image
          className="col-[1] row-[1/-1] h-[50vh] w-full object-cover"
          src="/assets/sites/melodies/gala-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
        <h1
          className={`${CormorantType.className} col-[1] row-[1] px-4 pt-8 text-2xl leading-none font-bold tracking-wide uppercase`}
        >
          Melodies for Meals
        </h1>
        <p className="col-[1] row-[2] px-4 tracking-widest uppercase">Charity Gala</p>
      </header>
      <section className="mx-4 -mt-8 bg-stone-100 text-center text-balance">
        <p
          className={`${CormorantType.className} px-4 pt-6 pb-3 text-2xl leading-tight font-bold uppercase`}
        >
          Thank you for your contribution
        </p>
        <p className="px-4 text-stone-600">
          We have emailed your e-ticket together with your DonAid tracking link.
        </p>
        <nav className="grid gap-4 px-4 py-6 text-center">
          <Link
            className="rounded bg-blue-500 px-4 py-3 text-xl font-semibold text-red-50"
            href={`/track/${(await searchParams).tag}`}
          >
            Track donation
          </Link>
          <Link
            className="rounded border border-stone-300 px-4 py-3 text-xl"
            href={`/melodies/receipt?tag=${(await searchParams).tag}`}
            target="_blank"
          >
            Print receipt
          </Link>
        </nav>
      </section>
      <article className="mx-auto my-4 max-w-[32ch] rounded border border-stone-300 bg-stone-100">
        <header className="inline-flex px-2 py-2 text-xl">
          <Link
            href={`${process.env.NEXT_PUBLIC_HOME_URL}`}
            className="py-2 ps-4 font-extrabold tracking-[-0.5] text-blue-700"
          >
            <DonaidSmall className="me-[0.2em] inline-block h-[0.7em] w-auto align-baseline" />
            DonAid
          </Link>
          <Link className="ms-[0.2em] py-2 pe-4" href="/">
            Donation Tracker
          </Link>
        </header>
        <QRCodeSVG
          className="h-auto w-full px-6"
          value={url}
          size={128}
          level={'H'}
          bgColor="transparent"
          imageSettings={{
            src: '/assets/sites/donaid/donaid-qr-logo.svg',
            width: 32,
            height: 32,
            excavate: true,
          }}
        />
        <Link className="block px-6 py-4 text-sm text-stone-500" href={url}>
          {url}
        </Link>
        <footer className="rounded-b bg-gradient-to-r from-[#0000FF] to-[#00FFD4] px-6 py-2 text-center font-extrabold text-white">
          See the money arrive
        </footer>
      </article>
    </main>
  );
}
