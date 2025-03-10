import ThanksArticle from '@/components/shared/thanks-article';
import { CormorantType } from '@/sources/fonts';
import DonaidSmall from '@/sources/graphics/donaidSmall';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const tag = `${(await searchParams).tag}`;
  const receipt = `/melodies/receipt?tag=${tag}`;
  const track = `/track/${tag}`;
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}${track}`;
  const home = `${process.env.NEXT_PUBLIC_HOME_URL}`;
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
        <ThanksArticle
          home={home}
          url={url}
          className="mx-auto my-4 max-w-[32ch] rounded border border-stone-300 bg-stone-100"
        />
        <nav className="sticky bottom-0 grid gap-4 bg-stone-100 px-4 py-6 text-center [box-shadow:0px_-8px_16px_theme(colors.stone.100)]">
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
    </main>
  );
}
