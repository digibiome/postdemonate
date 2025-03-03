import { LalezarType } from '../../../sources/fonts';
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
      <header className="grid grid-rows-[auto_auto_1fr] text-center text-stone-200">
        <Image
          className="col-[1] row-[1/-1] h-[50vh] object-cover"
          src="/assets/sites/moonbucks/luna-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
        <h1
          className={`${LalezarType.className} col-[1] row-[1] px-4 pt-8 text-3xl leading-none font-bold tracking-wide uppercase`}
        >
          Luna Campaign
        </h1>
        <p className="col-[1] row-[2] px-4 tracking-widest uppercase">By Usagi Shelter</p>
      </header>
      <section className="-mt-8 rounded-t-3xl bg-stone-100 text-center text-balance">
        <p
          className={`${LalezarType.className} px-4 pt-5 text-2xl leading-tight font-bold tracking-wide text-[#026939] uppercase`}
        >
          Moonbucks
        </p>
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
        <nav
          className={`${LalezarType.className} sticky bottom-0 grid gap-4 bg-stone-100 px-4 py-6 text-center text-xl leading-none tracking-wide uppercase [box-shadow:0px_-4px_10px_theme(colors.stone.100)]`}
        >
          <Link
            className="rounded-2xl bg-[#026939] px-4 pt-5 pb-4 text-green-50"
            href={`/track/${(await searchParams).tag}`}
          >
            Track donation
          </Link>
          <Link
            className="rounded-2xl border border-stone-300 px-4 pt-5 pb-4"
            href={`/moonbucks/receipt?tag=${(await searchParams).tag}`}
            target="_blank"
          >
            Print receipt
          </Link>
        </nav>
      </section>
    </main>
  );
}
