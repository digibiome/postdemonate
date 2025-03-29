import Link from 'next/link';
import Image from 'next/image';
import { getAllOverviews, getFeaturedOverview } from '@/services/campaign';
import { RM } from '@/libraries/utilities';

export default async function Charities() {
  const featured = await getFeaturedOverview();
  const campaigns = (await getAllOverviews()).filter(
    (campaign) => campaign.slug !== featured?.slug,
  );
  return (
    <main>
      <h1 className="sr-only">Campaigns overview</h1>
      {featured && (
        <section className="relative grid p-4" aria-labelledby="hero">
          <h2 className="text-xs text-stone-500" id="hero">
            Featured campaign
          </h2>
          <h3 className="pb-1.5 text-xl font-semibold">
            <Link href={`/campaigns/${featured.slug}`}>
              <span className="absolute inset-0"></span>
              {featured.name}
            </Link>
          </h3>
          <figure className="grid overflow-hidden rounded-xl">
            <picture className="col-[1] row-[1/3] bg-black">
              <Image
                className="min-h-[60lvh] w-full object-cover [mask-image:linear-gradient(white_25%,transparent_200%)]"
                src={`/assets/campaigns/${featured.slug}/hero.png`}
                alt=""
                width={720}
                height={240}
              />
            </picture>
            <figcaption className="relative isolate col-[1] row-[2] grid gap-y-2 px-5 pt-8 pb-5 text-white">
              <div className="to-stone-transparent absolute inset-0 -z-10 bg-gradient-to-t from-black/50 backdrop-blur-lg [mask-image:linear-gradient(transparent,white_25%)]"></div>
              <p className="text-sm">{featured.summary}</p>
              <label className="sr-only" htmlFor="progress-1">
                Progress
              </label>
              <progress
                id="progress-1"
                className="mt-1 h-1 w-full [[value]]:appearance-none"
                value={featured.progress}
                max={featured.target || featured.progress}
              >
                {RM(featured.progress)} / {RM(featured.target || featured.progress)}
              </progress>
              <p className="font-semibold" aria-hidden>
                {RM(featured.progress)} / {RM(featured.target || featured.progress)}
              </p>
            </figcaption>
          </figure>
        </section>
      )}

      <section>
        <h2 className="sr-only">Campaigns</h2>
        <ul className="grid gap-y-6 p-4">
          {campaigns.map((campaign) => (
            <li className="relative grid gap-y-4 overflow-hidden rounded-xl" key={campaign.slug}>
              <h3 className="sr-only leading-tight font-semibold">
                <Link href={`/campaigns/${campaign.slug}`}>{campaign.name}</Link>
              </h3>
              <figure className="grid">
                <Image
                  className="col-[1] row-[1/3] aspect-video h-auto w-full object-cover"
                  src={`/assets/campaigns/${campaign.slug}/hero.png`}
                  alt=""
                  width={720}
                  height={240}
                />
                <figcaption className="isolate col-[1] row-[2] grid text-xs text-white [&>*]:[grid-area:1/1]">
                  <div className="to-stone-transparent -z-10 bg-gradient-to-t from-black/50 backdrop-blur-lg [mask-image:linear-gradient(transparent,white_25%)]"></div>
                  <div className="grid gap-y-2 px-5 pt-8 pb-5">
                    <p className="text-lg leading-tight font-semibold" aria-hidden>
                      <Link href={`/campaigns/${campaign.slug}`}>
                        <span className="absolute inset-0"></span>
                        {campaign.name}
                      </Link>
                    </p>
                    <p className="sr-only">{campaign.summary}</p>
                    <label className="sr-only" htmlFor="progress-1">
                      Progress
                    </label>
                    <progress
                      id="progress-1"
                      className="mt-1 h-1 w-full [[value]]:appearance-none"
                      value={campaign.progress}
                      max={campaign.target || campaign.progress}
                    >
                      {RM(campaign.progress)} / {RM(campaign.target || campaign.progress)}
                    </progress>
                    <p className="font-semibold" aria-hidden>
                      {RM(campaign.progress)} / {RM(campaign.target || campaign.progress)}
                    </p>
                  </div>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
