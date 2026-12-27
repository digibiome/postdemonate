import Forward from '@/components/graphics/forward';
import Money from '@/components/graphics/money';
import { withCurrency } from '@/libraries/money';
import Image from 'next/image';
import Link from 'next/link';

type Partner = { name: string | null; slug: string | null };

/** The list page of the merchants, charities or campaigns, with one featured on top. */
export default function PartnerList({
  path,
  name,
  plural,
  featured,
  partners,
}: {
  /** The section's address, which its pictures share. */
  path: 'merchants' | 'charities' | 'campaigns';
  name: string;
  plural: string;
  featured: (Partner & { summary: string | null; donationTotal: number }) | null;
  /** Everyone, the featured one included. Each shows its total, if it comes with one. */
  partners: (Partner & { donationTotal?: number })[];
}) {
  return (
    <main>
      <h1 className="sr-only">{plural} overview</h1>
      {featured && (
        <div className="overview__featured">
          <header className="overview__featuredheader">
            <h2>{`Featured ${name.toLowerCase()}`}</h2>
          </header>
          <picture className="overview__featuredbg">
            <Image
              className="overview__featuredimg"
              src={`/assets/${path}/${featured.slug}/hero.jpg`}
              width={720}
              height={240}
              alt=""
            />
          </picture>
          <article className="overview__featuredfg relative">
            <hgroup className="overview__featuredhgroup">
              <h3 className="overview__featuredheading">
                {featured.name}
                <Link href={`/${path}/${featured.slug}`}>
                  <span className="absolute inset-x-5 inset-y-4 rounded-xl"></span>
                  <span className="sr-only">Visit {name}</span>
                  <Forward className="hidden size-3" />
                </Link>
              </h3>
              <p className="overview__featuredpara">{featured.summary}</p>
            </hgroup>
            <dl className="overview__featuredlist">
              <dt className="overview__featuredlisticon">
                <Money className="size-6" />
                <span className="sr-only">Donation collected</span>
              </dt>
              <dd className="overview__featuredlistitem">
                {withCurrency(featured.donationTotal)} collected
              </dd>
            </dl>
          </article>
        </div>
      )}

      <section>
        <h2 className="sr-only">{plural}</h2>
        <ul className="grid grid-cols-1 gap-2 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-14">
          {partners
            .filter((partner) => partner.slug !== featured?.slug)
            .map((partner) => (
              <li
                className="relative grid gap-y-4 overflow-hidden rounded-xl lg:h-[25lvh]"
                key={partner.slug}
              >
                <picture className="col-[1] row-[1] overflow-hidden rounded-xl bg-stone-900/90">
                  <Image
                    className="h-full w-full rounded-xl [mask-image:linear-gradient(white_50%,transparent)] object-cover"
                    src={`/assets/${path}/${partner.slug}/hero.jpg`}
                    width={720}
                    height={240}
                    alt=""
                  />
                </picture>
                <article className="relative isolate col-[1] row-[1] flex flex-col p-2 sm:grid sm:grid-cols-2 sm:grid-rows-[auto_1fr_auto]">
                  <div className="mt-auto px-1.5 py-4 sm:col-[1/3] sm:row-[2]">
                    <h3 className="text-xl leading-[1.1] text-white">
                      {partner.name}
                      <Link href={`/${path}/${partner.slug}`}>
                        <span className="absolute inset-0 rounded-xl"></span>
                        <span className="sr-only">Visit {name}</span>
                        <Forward className="hidden size-3" />
                      </Link>
                    </h3>
                  </div>
                  {partner.donationTotal !== undefined && (
                    <dl className="flex items-stretch text-xs leading-none sm:col-[2] sm:row-[1] sm:justify-self-end">
                      <dt>
                        <Money className="size-6 rounded-xl bg-stone-700 p-1 text-stone-300" />
                        <span className="sr-only">Donation collected</span>
                      </dt>
                      <dd className="flex grow justify-between sm:grow-0 sm:justify-normal">
                        <p className="grid items-center rounded-xl bg-stone-700 px-3 py-0.5 font-medium text-stone-300">
                          {withCurrency(partner.donationTotal)} collected
                        </p>
                      </dd>
                    </dl>
                  )}
                </article>
              </li>
            ))}
        </ul>
      </section>
    </main>
  );
}
