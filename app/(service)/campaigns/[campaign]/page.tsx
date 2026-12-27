import Clock from '@/components/graphics/clock';
import Money from '@/components/graphics/money';
import People from '@/components/graphics/people';
import Shop from '@/components/graphics/shop';
import PartnerProfile from '@/components/partners/profile';
import { withCurrency } from '@/libraries/money';
import { getMonthYear } from '@/libraries/temporal';
import { getDetails } from '@/services/campaign';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function Campaign({ params }: { params: Promise<{ campaign: string }> }) {
  const campaign = await getDetails(decodeURIComponent((await params).campaign));
  if (!campaign) notFound();
  const { charity } = campaign;
  const period = `${getMonthYear(campaign.launchedAt)} - ${getMonthYear(campaign.endedAt)}`;

  return (
    <PartnerProfile
      path="campaigns"
      name="Campaign"
      partner={campaign}
      contact="campaign@postdonate.com"
      numbers={[
        { icon: People, text: `${campaign.donationCount} donations` },
        { icon: Money, text: `${withCurrency(campaign.donationTotal)} collected` },
        { icon: Clock, text: period },
      ]}
      headerLink={
        <Link className="flex items-center text-sm" href={`/charities/${charity.slug}`}>
          <Image
            className="border-line rounded-xl border bg-white p-1"
            src={`/assets/charities/${charity.slug}/logo.png`}
            alt=""
            width={32}
            height={32}
          />
          <span className="bg-control rounded-xl px-3 py-1.25">{charity.name}</span>
        </Link>
      }
    >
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
    </PartnerProfile>
  );
}
