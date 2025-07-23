import Image from 'next/image';
import Link from 'next/link';
import ThanksArticle from '@/components/sites/thanks-article';
import { LalezarType } from '@/libraries/fonts';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [p: string]: string | string[] | undefined }>;
}) {
  const tag = (await searchParams).tag || '';
  const receipt = `/runrise/receipt?tag=${tag}`;
  const track = `/donations/${tag}`;
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}${track}`;
  const home = `${process.env.NEXT_PUBLIC_HOME_URL}`;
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
        <ThanksArticle
          home={home}
          url={url}
          className={`mx-auto my-4 max-w-[32ch] rounded border border-stone-300 bg-stone-100`}
        />
        <nav className="sticky bottom-0 grid gap-4 bg-stone-100 pt-4 pb-6 text-center [box-shadow:0px_-8px_16px_theme(colors.stone.100)]">
          <Link
            className={`${LalezarType.className} rounded-xl bg-orange-400 px-4 pt-5 pb-4 text-xl leading-none tracking-wider text-white uppercase`}
            href={track}
          >
            Track donation
          </Link>
          <Link
            className={`${LalezarType.className} rounded-xl border border-stone-300 px-4 pt-5 pb-4 text-xl leading-none tracking-wider uppercase`}
            href={receipt}
            target="_blank"
          >
            Print receipt
          </Link>
        </nav>
      </section>
    </main>
  );
}
