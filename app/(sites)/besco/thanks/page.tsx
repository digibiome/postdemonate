import Image from 'next/image';
import Link from 'next/link';
import ThanksArticle from '@/components/sites/thanks-article';

export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ [p: string]: string | string[] | undefined }>;
}) {
  const tag = (await searchParams).tag;
  const receipt = `/besco/receipt?tag=${tag}`;
  const track = `/donations/${tag || ''}`;
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}${track}`;
  const home = `${process.env.NEXT_PUBLIC_HOME_URL}`;
  return (
    <>
      <main className="flex-1 overflow-y-auto rounded-md border border-stone-300 bg-stone-200 text-center text-sm leading-[1.25] [--spacing:0.15rem]">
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
            className="h-auto w-full rounded object-cover"
            src="/assets/sites/besco/hopewell-hero.png"
            width={720}
            height={240}
            alt=""
          />
        </picture>
        <p className="px-4 pt-6 pb-3 text-[1.35em] leading-tight font-black">
          Thank you for shopping with us!
        </p>
        <p className="px-4 text-[1.25em] text-stone-600">
          Your contribution to Hopewell Campaign helps build water lines in rural areas.
        </p>
        <ThanksArticle
          home={home}
          url={url}
          className={`m-4 mx-auto max-w-[32ch] rounded border border-stone-300 bg-stone-100`}
        />
        <nav className="sticky bottom-0 grid gap-4 bg-stone-50 px-4 py-6 text-center [box-shadow:0px_-8px_16px_theme(colors.stone.100)]">
          <Link
            href={track}
            className="rounded bg-[#000AFF] p-6 text-[1.15em] font-extrabold text-red-50"
          >
            Track
          </Link>
          <Link
            href={receipt}
            target="_blank"
            className="rounded border border-stone-300 p-6 text-[1.15em] font-extrabold"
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
