import Link from 'next/link';
import Image from 'next/image';
import { getAllOverviews, getFeaturedOverview } from '@/services/charity';
import { withCurrency } from '@/libraries/money';
import Money from '@/components/graphics/money';
import Forward from '@/components/graphics/forward';

export default async function Charities() {
  const featured = await getFeaturedOverview();
  const charities = (await getAllOverviews()).filter((charity) => charity.slug !== featured?.slug);
  let progressCount = 0;
  let progressAmount = 0;
  featured?.campaigns.forEach((campaign) => {
    progressCount = progressCount + campaign.count;
    progressAmount = progressAmount + campaign.progress;
  });

  return (
    <main>
      <h1 className="sr-only">Charities overview</h1>
      {featured && (
        <div className="overview__featured" id="charity-hero">
          <header className="overview__featuredheader">
            <h2>Featured charity</h2>
          </header>
          <picture className="overview__featuredbg">
            <Image
              className="overview__featuredimg"
              src={`/assets/charities/${featured.slug}/hero.jpg`}
              width={720}
              height={240}
              alt=""
            />
          </picture>
          <article className="overview__featuredfg relative">
            <hgroup className="overview__featuredhgroup">
              <h3 className="overview__featuredheading">
                {featured.name}
                <Link href={`/charities/${featured.slug}`}>
                  <span className="absolute inset-x-5 inset-y-4 rounded-xl"></span>
                  <span className="sr-only">Visit Charity</span>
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
                {withCurrency(progressAmount)} collected
              </dd>
            </dl>
          </article>
        </div>
      )}

      <section>
        <h2 className="sr-only">Charities</h2>
        <ul className="grid grid-cols-1 gap-2 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-14">
          {charities.map((charity) => (
            <li
              className="relative grid gap-y-4 overflow-hidden rounded-xl lg:h-[25lvh]"
              key={charity.slug}
            >
              <picture className="col-[1] row-[1] overflow-hidden rounded-xl bg-stone-900/90">
                <Image
                  className="h-full w-full rounded-xl [mask-image:linear-gradient(white_50%,transparent)] object-cover"
                  src={`/assets/charities/${charity.slug}/hero.jpg`}
                  width={720}
                  height={240}
                  alt=""
                />
              </picture>
              <article className="relative isolate col-[1] row-[1] flex flex-col p-2 sm:grid sm:grid-cols-2 sm:grid-rows-[auto_1fr_auto]">
                <div className="mt-auto px-1.5 py-4 sm:col-[1/3] sm:row-[2]">
                  <h3 className="text-xl leading-[1.1] text-white">
                    {charity.name}
                    <Link href={`/charities/${charity.slug}`}>
                      <span className="absolute inset-0 rounded-xl"></span>
                      <span className="sr-only">Visit Merchant</span>
                      <Forward className="hidden size-3" />
                    </Link>
                  </h3>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
