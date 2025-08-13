import ThanksArticle from '@/components/sites/thanks-article';
import Image from 'next/image';
import Link from 'next/link';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const tag = (await searchParams).tag;
  const receipt = `/mcgyver/receipt?tag=${tag}`;
  const track = `/donations/${tag}`;
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}${track}`;
  const home = `${process.env.NEXT_PUBLIC_HOME_URL}`;

  return (
    <>
      <main className="grid flex-1 overflow-y-auto rounded-md border border-stone-300 bg-stone-200 text-sm leading-[1.25] [--spacing:0.15rem] sm:grid-cols-2 sm:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] lg:px-12 2xl:mx-auto 2xl:max-w-screen-xl">
        <header className="col-[1] row-[1] flex justify-center gap-4 p-4 sm:col-[1/3]">
          <Image
            className="me-auto h-8 w-auto"
            src="/assets/sites/mcgyver/mcgyver-logo.png"
            width={48}
            height={48}
            alt=""
          />
          <Image
            className="h-8 w-auto"
            src="/assets/sites/mcgyver/mcgyver-charity-logo.png"
            width={254}
            height={60}
            alt=""
          />
          <Image
            className="h-8 w-auto"
            src="/assets/sites/mcgyver/miracles-logo.png"
            width={140}
            height={56}
            alt=""
          />
        </header>
        <picture className="sm:min-h-50vh relative isolate col-[1] row-[2/4] grid h-full w-full grid-cols-1 grid-rows-1 px-4 sm:col-[1/3] lg:px-0">
          <Image
            className="absolute col-[1/2] row-[1/2] h-full w-full rounded-xl object-cover brightness-75"
            src="/assets/sites/mcgyver/miracles-hero.jpg"
            width={720}
            height={240}
            alt=""
          />
        </picture>
        <p className="relative col-[1] row-[2] p-8 text-center text-[1.5em] leading-tight font-extrabold text-white sm:max-w-[24ch] sm:py-4 sm:text-start lg:px-4 lg:text-4xl">
          Thank you!
          <br />
          Your kindness helps create miracles for tiny fighters!
        </p>
        <ThanksArticle
          home={home}
          url={url}
          className="relative col-[1/2] row-[3/5] mx-auto w-full max-w-[32ch] self-end p-4"
        />
        <nav className="sticky bottom-0 grid gap-4 bg-stone-200 px-4 py-8 text-center text-[1.25em] [box-shadow:0px_-8px_16px_theme(colors.stone.200)] sm:col-[1/3] sm:flex sm:justify-end sm:py-4 sm:shadow-none">
          <Link
            className="rounded-xl bg-red-600 p-6 font-extrabold text-red-50 sm:min-w-[16ch]"
            href={track}
          >
            Track donation
          </Link>
          <Link
            className="rounded-xl border border-stone-300 p-6 font-extrabold sm:min-w-[16ch]"
            href={receipt}
            target="_blank"
          >
            Print receipt
          </Link>
        </nav>
      </main>
      <aside>
        <p className="pt-4 pb-6 text-center">
          Lorem ipsum dolor sit amet, consectetur adipisicing elit. Illum possimus deserunt rerum?
        </p>
      </aside>
    </>
  );
}
