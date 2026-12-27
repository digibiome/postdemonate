import Clock from '@/components/graphics/clock';
import Money from '@/components/graphics/money';
import People from '@/components/graphics/people';
import { withCurrency } from '@/libraries/money';
import { getMonthYear } from '@/libraries/temporal';
import { getDetails } from '@/services/campaign';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import News from '@/components/graphics/news';
import Shop from '@/components/graphics/shop';

export default async function Campaign({ params }: { params: Promise<{ campaign: string }> }) {
  const campaignSlug = decodeURIComponent((await params).campaign);
  const campaign = await getDetails(campaignSlug);
  if (!campaign) notFound();

  return (
    <main className="partner__profile group" aria-labelledby="hero">
      <header className="partner__header">
        <hgroup className="grid gap-2">
          <h1 className="text-xs leading-none">Campaign</h1>
          <h2 className="text-xl leading-none sm:text-3xl">{campaign.name}</h2>
        </hgroup>
        <Link className="flex items-center text-sm" href={`/charities/${campaign.charity.slug}`}>
          <Image
            className="border-line rounded-xl border bg-white p-1"
            src={`/assets/charities/${campaign.charity.slug}/logo.png`}
            alt=""
            width={32}
            height={32}
          />
          <span className="bg-control rounded-xl px-3 py-1.25">{campaign.charity.name}</span>
        </Link>
      </header>

      <nav className="partner__tabs">
        <fieldset className="me-4 flex shrink-0 gap-4">
          <label className="inline-flex items-center gap-2">
            <input className="peer sr-only" type="radio" name="menu" id="overview" defaultChecked />
            <span className="text-ink-muted peer-checked:border-b-ink peer-checked:text-ink inline-flex items-center gap-1.5 border-b-2 border-b-transparent py-2 peer-checked:font-medium">
              <News className="size-3.5" />
              Overview
            </span>
          </label>
        </fieldset>
        <a
          className="border-line-control my-1 ms-auto me-1 shrink-0 rounded-xl border px-3 py-1"
          href="mailto:campaign@postdonate.com"
        >
          Contact
        </a>
        <a
          className="border-line-control my-1 shrink-0 rounded-xl border px-3 py-1"
          href={`https://${campaign.url}` || undefined}
        >
          Visit site
        </a>
      </nav>

      <article className="partner__content group-[:has(#overview:checked)]:grid">
        <picture className="partner__bg">
          <Image
            className="partner__img"
            src={`/assets/campaigns/${campaign.slug}/hero.jpg`}
            alt=""
            width={720}
            height={240}
          />
        </picture>
        <p className="partner__desc">{`${campaign.about}`}</p>
        <ul aria-label="Campaign numbers" className="partner__numbers">
          <li className="partner__number">
            <People className="partner__numbericon" />
            <p className="partner__numbertext">{`${campaign.donationCount} donations`}</p>
          </li>
          <li className="partner__number">
            <Money className="partner__numbericon" />
            <p className="partner__numbertext">{`${withCurrency(campaign.donationTotal)} collected`}</p>
          </li>
          <li className="partner__number">
            <Clock className="partner__numbericon" />
            <p className="partner__numbertext">
              <span>{getMonthYear(campaign.launchedAt)}</span>
              {` - `}
              <span>{getMonthYear(campaign.endedAt)}</span>
            </p>
          </li>
        </ul>
        <aside className="partner__ship">
          <h3 id="merchant-list" className="partner__number flex-row sm:flex-row-reverse">
            <Shop className="partner__numbericon" />
            <span className="partner__numbertext">Collected from</span>
          </h3>
          <ul aria-labelledby="merchant-list">
            {campaign.partnerships.map(({ merchant }) => (
              <li className="partner__number sm:flex-flow-reverse flex-row" key={merchant.slug}>
                <Image
                  className="partner__numbericon border-[0.5px] border-stone-300 bg-stone-200"
                  src={`/assets/merchants/${merchant.slug}/logo.png`}
                  width={32}
                  height={32}
                  alt=""
                />
                <Link className="partner__numbertext" href={`/merchants/${merchant.slug}`}>
                  {merchant.name}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </article>
    </main>
  );
}
