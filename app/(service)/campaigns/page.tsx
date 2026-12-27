import Link from 'next/link';
import Image from 'next/image';
import { getAllOverviews, getFeaturedOverview } from '@/services/campaign';
import { withCurrency } from '@/libraries/money';
import Money from '@/components/graphics/money';
import Forward from '@/components/graphics/forward';

export default async function Campaigns() {
  const featured = await getFeaturedOverview();
  const campaigns = (await getAllOverviews()).filter(
    (campaign) => campaign.slug !== featured?.slug,
  );
  return (
    <main>
      <h1 className="sr-only">Campaigns overview</h1>
      {featured && (
        <div className="overview__featured" id="campaign-hero">
          <header className="overview__featuredheader">
            <h2>Featured campaign</h2>
          </header>
          <picture className="overview__featuredbg">
            <Image
              className="overview__featuredimg"
              src={`/assets/campaigns/${featured.slug}/hero.jpg`}
              width={720}
              height={240}
              alt=""
            />
          </picture>
          <article className="overview__featuredfg relative">
            <hgroup className="overview__featuredhgroup">
              <h3 className="overview__featuredheading">
                {featured.name}
                <Link href={`/campaigns/${featured.slug}`}>
                  <span className="absolute inset-x-5 inset-y-4 rounded-xl"></span>
                  <span className="sr-only">Visit Campaign</span>
                  <Forward className="hidden size-3" />
                </Link>
              </h3>
              <p className="overview__featuredpara">{featured.summary}</p>
            </hgroup>
            <dl className="overview__featuredlist">
              <dd className="overview__featuredlisticon">
                <Money className="size-6" />
                <span className="sr-only">Donation collected</span>
              </dd>
              <dt className="overview__featuredlistitem">
                {withCurrency(featured.donationTotal)} collected
              </dt>
            </dl>
          </article>
        </div>
      )}

      <section>
        <h2 className="sr-only">Campaigns</h2>
        <ul className="grid grid-cols-1 gap-2 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-14">
          {campaigns.map((campaign) => (
            <li
              className="relative grid gap-y-4 overflow-hidden rounded-xl lg:h-[25lvh]"
              key={campaign.slug}
            >
              <picture className="col-[1] row-[1] overflow-hidden rounded-xl bg-stone-900/90">
                <Image
                  className="h-full w-full rounded-xl [mask-image:linear-gradient(white_50%,transparent)] object-cover"
                  src={`/assets/campaigns/${campaign.slug}/hero.jpg`}
                  width={720}
                  height={240}
                  alt=""
                />
              </picture>
              <article className="relative isolate col-[1] row-[1] flex flex-col p-2 sm:grid sm:grid-cols-2 sm:grid-rows-[auto_1fr_auto]">
                <div className="mt-auto px-1.5 py-4 sm:col-[1/3] sm:row-[2]">
                  <h3 className="text-xl leading-[1.1] text-white">
                    {campaign.name}
                    <Link href={`/campaigns/${campaign.slug}`}>
                      <span className="absolute inset-0 rounded-xl"></span>
                      <span className="sr-only">Visit Campaign</span>
                      <Forward className="hidden size-3" />
                    </Link>
                  </h3>
                </div>
                <dl className="flex items-stretch text-xs leading-none sm:col-[2] sm:row-[1] sm:justify-self-end">
                  <dd>
                    <Money className="size-6 rounded-xl bg-stone-700 p-1 text-stone-300" />
                    <span className="sr-only">Donation collected</span>
                  </dd>
                  <dt className="flex grow justify-between sm:grow-0 sm:justify-normal">
                    <p className="grid items-center rounded-xl bg-stone-700 px-3 py-0.5 font-medium text-stone-300">
                      {withCurrency(campaign.donationTotal)} collected
                    </p>
                  </dt>
                </dl>
              </article>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
