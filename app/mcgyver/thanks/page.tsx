import ThanksArticle from '@/components/shared/thanks-article';
import Image from 'next/image';
import Link from 'next/link';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const tag = (await searchParams).tag;
  const receipt = `/mcgyver/receipt?tag=${tag}`;
  const track = `/track/${tag}`;
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}${track}`;
  const home = `${process.env.NEXT_PUBLIC_HOME_URL}`;

  return (
    <main>
      <header className="flex gap-4 p-4">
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
      <picture className="block px-4">
        <Image
          className="h-[20vh] w-full rounded object-cover"
          src="/assets/sites/mcgyver/miracles-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
      </picture>
      <p className="px-4 pt-8 text-center text-4xl font-extrabold">
        Thank you! Your kindness helps create miracles for tiny fighters!
      </p>
      <ThanksArticle
        home={home}
        url={url}
        className="mx-auto my-4 max-w-[32ch] rounded border border-stone-300 bg-stone-100"
      />
      <nav className="sticky bottom-0 grid gap-4 bg-stone-200 px-4 py-8 text-center [box-shadow:0px_-8px_16px_theme(colors.stone.200)]">
        <Link className="rounded bg-red-600 p-4 text-xl font-extrabold text-red-50" href={track}>
          Track donation
        </Link>
        <Link
          className="rounded border border-stone-300 p-4 text-xl font-extrabold"
          href={receipt}
          target="_blank"
        >
          Print receipt
        </Link>
      </nav>
    </main>
  );
}
