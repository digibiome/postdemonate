import DonaidSmall from '@/components/graphics/donaidSmall';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { sites } from '@/components/demo/sites';
import { handlePrint } from '@/libraries/utilities';

export default function ReceiptPreview({
  children,
  site,
  tag,
}: {
  children: ReactNode;
  site: (typeof sites)[number];
  tag: string;
}) {
  return (
    <>
      <header>
        <h1 className="flex">
          <a className="flex items-baseline gap-x-[0.2em] text-[1.25rem]" href="/">
            <b>DonAid</b>
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" fill="white" />
            {site.title}
          </a>
        </h1>
      </header>
      <main>
        <figure>
          {children} <figcaption>{site.receipt}</figcaption>
        </figure>
        <nav>
          <Link href={`/donations/${tag}`}>View tracking</Link>
          <Link
            href={`/${site.slug}/print/${tag}`}
            onClick={(event) => {
              event.preventDefault();
              handlePrint(`/${site.slug}/print/${tag}`);
            }}
          >
            Print
          </Link>
        </nav>
      </main>
    </>
  );
}
