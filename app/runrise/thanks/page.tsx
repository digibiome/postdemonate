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
    <main className="grid gap-5 p-6">
      <header className="contents">
        <Image
          className="h-56 w-full rounded-lg object-cover"
          src="/assets/sites/runrise/runrise-hero.png"
          width={1080}
          height={799}
          alt=""
        />
        <div className="rounded-lg border-t-[6px] border-orange-400 bg-stone-100 px-6 py-4 text-lg">
          <h1 className={`${LalezarType.className} text-3xl leading-none uppercase`}>Run & Rise</h1>
          <p>Helping Young Minds Shine Bright</p>
          <p>11 Sep 2025 · MAEPS Serdang</p>
        </div>
      </header>
      <section className="rounded-lg border-t-[6px] border-orange-400 bg-stone-100 px-6">
        <p className={`${LalezarType.className} pt-5 pb-1 text-2xl leading-none uppercase`}>
          Thanks for participating!
        </p>
        <p className="py-1 text-stone-600">
          Your entry voucher has been sent to your email together with your donation tracking link
          with DonAid.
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
        <nav className="sticky bottom-0 grid gap-4 bg-stone-100 pt-4 pb-6 text-center [box-shadow:0px_-8px_16px_theme(colors.stone.100)]">
          <Link
            className={`${LalezarType.className} rounded-xl bg-orange-400 px-4 pt-5 pb-4 text-xl leading-none tracking-wider text-white uppercase`}
            href={`/track/${(await searchParams).tag}`}
          >
            Track donation
          </Link>
          <Link
            className={`${LalezarType.className} rounded-xl border border-stone-300 px-4 pt-5 pb-4 text-xl leading-none tracking-wider uppercase`}
            href={`/runrise/receipt?tag=${(await searchParams).tag}`}
            target="_blank"
          >
            Print receipt
          </Link>
        </nav>
      </section>
    </main>
  );
}
