import ThanksArticle from '@/components/sites/thanks-article';
import { CormorantType } from '@/libraries/fonts';
import Image from 'next/image';
import Link from 'next/link';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const tag = `${(await searchParams).tag}`;
  const receipt = `/melodies/receipt?tag=${tag}`;
  const track = `/donations/${tag}`;
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}${track}`;
  const home = `${process.env.NEXT_PUBLIC_HOME_URL}`;
  return (
    <>
      <main className="grid flex-1 overflow-y-auto rounded-md border border-stone-300 bg-stone-200 text-sm leading-[1.25] [--spacing:0.15rem]">
        <header className="grid grid-rows-[auto_auto_1fr] text-center">
          <Image
            className="col-[1] row-[1/-1] h-[50vh] w-full object-cover"
            src="/assets/sites/melodies/gala-hero.jpg"
            width={720}
            height={240}
            alt=""
          />
          <h1
            className={`${CormorantType.className} col-[1] row-[1] px-4 pt-8 text-[1.35em] leading-none font-bold tracking-wide uppercase`}
          >
            Melodies for Meals
          </h1>
          <p className="col-[1] row-[2] px-4 tracking-widest uppercase">Charity Gala</p>
        </header>
        <section className="mx-4 -mt-8 bg-stone-100 text-center text-balance">
          <p
            className={`${CormorantType.className} px-4 pt-6 pb-3 text-[1.35em] leading-tight font-bold uppercase`}
          >
            Thank you for your contribution
          </p>
          <p className="px-4 text-stone-600">
            We have emailed your e-ticket together with your DonAid tracking link.
          </p>
          <ThanksArticle
            home={home}
            url={url}
            className="mx-auto my-4 w-full max-w-[32ch] rounded border border-stone-300 bg-stone-100"
          />
          <nav className="sticky bottom-0 grid gap-4 bg-stone-100 px-4 py-6 text-center [box-shadow:0px_-8px_16px_theme(colors.stone.100)]">
            <Link
              className="rounded bg-blue-500 p-6 text-[1.25em] font-semibold text-red-50"
              href={track}
            >
              Track donation
            </Link>
            <Link
              className="rounded border border-stone-300 p-6 text-[1.25em]"
              href={receipt}
              target="_blank"
            >
              Print receipt
            </Link>
          </nav>
        </section>
      </main>
      <aside>
        <p className="pt-4 pb-6 text-center">
          Lorem ipsum dolor sit amet, consectetur adipisicing elit. Illum possimus deserunt rerum?
        </p>
      </aside>
    </>
  );
}
