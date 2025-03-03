import DonaidSmall from '@/sources/graphics/donaidSmall';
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
    <main>
      <header className="flex items-center justify-between p-4">
        <Image
          className="h-5 w-auto"
          src="/assets/sites/besco/besco-logo.png"
          width={196}
          height={48}
          alt=""
        />
        <Image
          className="h-8 w-auto"
          src="/assets/sites/besco/watergate-logo.png"
          width={126}
          height={36}
          alt=""
        />
      </header>
      <picture className="block px-4">
        <Image
          className="h-[20vh] w-full rounded object-cover"
          src="/assets/sites/besco/hopewell-hero.png"
          width={720}
          height={240}
          alt=""
        />
      </picture>
      <p className="px-4 pt-6 pb-3 text-3xl leading-tight font-black">
        Thank you for shopping with us!
      </p>
      <p className="px-4 text-xl text-stone-600">
        Your contribution to Hopewell Campaign helps build water lines in rural areas.
      </p>
      <nav className="grid gap-4 px-4 py-6 text-center">
        <Link
          className="rounded bg-[#000AFF] p-4 text-xl font-extrabold text-red-50"
          href={`/track/${(await searchParams).tag}`}
        >
          Track donation
        </Link>
        <Link
          className="rounded border border-stone-300 p-4 text-xl font-extrabold"
          href={`/besco/receipt?tag=${(await searchParams).tag}`}
          target="_blank"
        >
          Print receipt
        </Link>
      </nav>
      <article className="mx-auto max-w-[32ch] rounded border border-stone-300 bg-stone-100">
        <header className="inline-flex px-2 pt-2 text-xl">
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
