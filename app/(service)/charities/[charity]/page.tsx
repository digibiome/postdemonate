import { withCurrency } from '@/libraries/money';
import { getDetails } from '@/services/charity';
import Image from 'next/image';
import Money from '@/components/graphics/money';
import News from '@/components/graphics/news';
import QRCode from '@/components/graphics/qrCode';
import Flag from '@/components/graphics/flag';

export default async function Charity({ params }: { params: Promise<{ charity: string }> }) {
  const charitySlug = decodeURIComponent((await params).charity);
  const charity = await getDetails(charitySlug);
  if (!charity) {
    return;
  }
  let donationCount = 0;
  let donationTotal = 0;
  charity.campaigns.forEach((campaign) => {
    campaign.partnerships.forEach((partnership) => {
      donationCount = donationCount + partnership.donations.length;
      partnership.donations.forEach((donation) => {
        donationTotal = donationTotal + donation.amount;
      });
    });
  });
  return (
    <main className="partner__profile group" aria-labelledby="hero">
      <header className="partner__header">
        <hgroup className="grid grow gap-2">
          <h1 className="text-xs leading-none">Charity</h1>
          <h2 className="inline-flex items-center gap-2 text-xl leading-none sm:text-3xl">
            <Image
              className="rounded-xl border border-stone-300 bg-white p-1"
              src={`/assets/charities/${charity.slug}/logo.png`}
              alt=""
              width={32}
              height={32}
            />
            {charity.name}
          </h2>
        </hgroup>
      </header>

      <nav className="partner__tabs">
        <fieldset className="me-4 flex shrink-0 gap-4">
          <label className="inline-flex items-center gap-2">
            <input className="peer sr-only" type="radio" name="menu" id="overview" defaultChecked />
            <span className="inline-flex items-center gap-1.5 border-b-2 border-b-transparent py-2 text-stone-500 peer-checked:border-b-stone-700 peer-checked:font-medium peer-checked:text-stone-700">
              <News className="size-3.5" />
              Overview
            </span>
          </label>
        </fieldset>
        <a
          className="my-1 ms-auto me-1 shrink-0 rounded-xl border border-stone-300 px-3 py-1"
          href="mailto:campaign@postdonate.com"
        >
          Contact
        </a>
        <a
          className="my-1 shrink-0 rounded-xl border border-stone-300 px-3 py-1"
          href={`https://${charity.url}` || undefined}
        >
          Visit site
        </a>
      </nav>

      <article className="partner__content group-[:has(#overview:checked)]:grid">
        <picture className="partner__bg">
          <Image
            className="partner__img"
            src={`/assets/charities/${charity.slug}/hero.jpg`}
            alt=""
            width={720}
            height={240}
          />
        </picture>
        <p className="partner__desc">{`${charity.about}`}</p>
        <ul aria-label="Campaign numbers" className="partner__numbers">
          <li className="partner__number">
            <QRCode className="partner__numbericon" />
            <p className="partner__numbertext">{`${donationCount} donations`}</p>
          </li>
          <li className="partner__number">
            <Money className="partner__numbericon" />
            <p className="partner__numbertext">{`${withCurrency(donationTotal)} collected`}</p>
          </li>
          <li className="partner__number">
            <Flag className="partner__numbericon" />
            <p className="partner__numbertext">{charity.campaigns.length} campaigns</p>
          </li>
        </ul>
      </article>
    </main>
  );
}
