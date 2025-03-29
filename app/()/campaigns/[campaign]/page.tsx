import Timid from '@/components/tracking/timid';
import Clock from '@/libraries/graphics/clock';
import Money from '@/libraries/graphics/money';
import People from '@/libraries/graphics/people';
import { getMonthYear, RM } from '@/libraries/utilities';
import { getDetails, getSomeDonations } from '@/services/campaign';
import { DonationStatus } from '@prisma/client';
import Image from 'next/image';
import Link from 'next/link';

export default async function Campaign({ params }: { params: Promise<{ campaign: string }> }) {
  const campaignSlug = decodeURIComponent((await params).campaign);
  const campaign = await getDetails(campaignSlug);
  const donations = await getSomeDonations(campaignSlug);

  return (
    <main
      className="group grid grid-cols-1 grid-rows-[auto_auto_1fr] overflow-x-hidden p-4"
      aria-labelledby="hero"
    >
      <header className="grid gap-1">
        <nav className="text-sm text-stone-500">
          <Link href="/">Home</Link> <span className="text-xs">{` > `}</span>
          <Link href="/campaigns">Campaigns</Link>
        </nav>
        <h1 className="text-2xl font-semibold">{campaign.campaignName}</h1>
        <Link
          className="flex items-center gap-1.5 text-sm tracking-[-0.02em]"
          href={`/charities/${campaign.charitySlug}`}
        >
          <Image
            className="rounded-full border border-stone-300 bg-white p-1"
            src={`/assets/charities/${campaign.charitySlug}/logo.png`}
            alt=""
            width={28}
            height={28}
          />
          <span>{campaign.charityName}</span>
        </Link>
      </header>

      <aside className="-mb-px flex gap-4 border-b border-b-stone-300 text-sm">
        <fieldset className="flex gap-4">
          <label className="inline-flex">
            <input className="peer sr-only" type="radio" name="menu" id="overview" defaultChecked />
            <span className="border-b-2 border-b-transparent py-2 peer-checked:border-b-stone-700">
              Overview
            </span>
          </label>
          <label className="inline-flex">
            <input className="peer sr-only" type="radio" name="menu" id="donations" />
            <span className="border-b-2 border-b-transparent py-2 peer-checked:border-b-stone-700">
              Donations
            </span>
          </label>
        </fieldset>
        <a className="ms-auto py-2" href="mailto:campaign@donaid.com">
          Contact
        </a>
        <a className="py-2" href={`https://${campaign.campaignUrl}` || undefined}>
          Visit site
        </a>
      </aside>

      <article className="hidden gap-4 py-5 group-[:has(#overview:checked)]:grid">
        <Image
          className="rounded-xl"
          src={`/assets/campaigns/${campaign.campaignSlug}/hero.png`}
          alt=""
          width={720}
          height={240}
        />
        <p className="px-1 text-sm leading-[1.4] tracking-[-0.01em] text-balance whitespace-pre-line">{`${campaign.campaignAbout}`}</p>
        <aside className="my-1 rounded-xl bg-stone-800 text-sm text-stone-300">
          <h2 id="numbers" className="sr-only">
            Campaign numbers
          </h2>
          <ul aria-labelledby="numbers" className="grid gap-3 px-5 pt-4">
            <li className="flex gap-3">
              <People className="mt-px size-5" />
              <p>{`${campaign.campaignCount} donations`}</p>
            </li>
            <li className="flex gap-3">
              <label htmlFor="progress">
                <Money className="mt-1 size-5" />
                <span className="sr-only">Campaign progress</span>
              </label>
              <div className="grow">
                <progress
                  id="progress"
                  className="col-span-2 h-1 w-full"
                  value={campaign.campaignProgress}
                  max={campaign.campaignTarget || campaign.campaignProgress}
                >
                  {RM(campaign.campaignProgress)} /{' '}
                  {RM(campaign.campaignTarget || campaign.campaignProgress)}
                </progress>
                <p className="text-xs">
                  {RM(campaign.campaignProgress)} /{' '}
                  {RM(campaign.campaignTarget || campaign.campaignProgress)}
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <label htmlFor="period">
                <Clock className="mt-px size-5" />
                <span className="sr-only">Campaign period</span>
              </label>
              <div className="flex grow items-center gap-1">
                <span aria-hidden>{getMonthYear(campaign.campaignStart)}</span>
                <progress
                  id="period"
                  className="col-span-2 h-1 flex-1 appearance-none"
                  value={campaign.campaignProgress}
                  max={campaign.campaignTarget || campaign.campaignProgress}
                >
                  RM {campaign.campaignProgress} / {campaign.campaignTarget}
                </progress>
                <span aria-hidden>{getMonthYear(campaign.campaignEnd)}</span>
              </div>
            </li>
          </ul>
          <h2 className="flex items-baseline gap-2 pt-6 pb-1 text-xs" id="merchants">
            <span className="w-4 border-t border-t-current/25 pt-[0.25em]"></span>
            Collected from
            <span className="flex-1 border-t border-t-current/25 pt-[0.25em]"></span>
          </h2>
          <ul className="px-5 pb-6" aria-labelledby="merchants">
            {campaign.merchants.map((merchant) => (
              <li className="flex gap-3" key={merchant.slug}>
                <Image
                  className="p-1"
                  src={`/assets/merchants/${merchant.slug}/logo.png`}
                  width={24}
                  height={24}
                  alt=""
                />
                <Link href={`/merchants/${merchant.slug}`}>{merchant.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </article>

      <article className="hidden grid-cols-1 items-start overflow-x-auto py-6 text-sm group-[:has(#donations:checked)]:grid">
        <table className="w-max table-auto">
          <thead>
            <tr>
              <th>Donation</th>
              <th>Merchant</th>
              <th>Acknowledgement</th>
              <th>Remittance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {donations.map((donation) => (
              <tr key={donation.tag}>
                <td>
                  <p className="inline-grid">
                    <span>{RM(donation.amount)}</span>
                    <Timid className="text-xs" text={donation.timestamp} />
                  </p>
                </td>
                <td>
                  <figure className="inline-flex items-baseline gap-1.5">
                    <Image
                      className="self-start p-0.5"
                      src={`/assets/merchants/${donation.merchantSlug}/logo.png`}
                      alt=""
                      width={24}
                      height={24}
                    />
                    <figcaption className="">
                      <dl>
                        <dd>{donation.merchantName}</dd>
                        <dt className="text-xs">{donation.siteName}</dt>
                      </dl>
                    </figcaption>
                  </figure>
                </td>
                <td>
                  {donation.acknowledgementId ? (
                    <p className="inline-grid">
                      <Link
                        className="lowercase first-letter:uppercase"
                        href={`/merchants/${donation.merchantSlug}?ack=${donation.acknowledgementId}`}
                      >
                        {donation.acknowledgementStatus}
                      </Link>
                      <Timid className="text-xs" text={donation.timestamp} />
                    </p>
                  ) : (
                    <p className="inline-grid">
                      {donation.merchantName} will report the donation by
                      <Timid className="text-xs" text={donation.acknowledgementNextDue} />
                    </p>
                  )}
                </td>
                <td>
                  {donation.remittanceId ? (
                    <p className="inline-grid">
                      <Link
                        className="lowercase first-letter:uppercase"
                        href={`/merchants/${donation.merchantSlug}?rem=${donation.remittanceId}`}
                      >
                        {donation.remittanceStatus}
                      </Link>
                      {donation.remittanceAdviceTimestamp && (
                        <Timid className="text-xs" text={donation.remittanceAdviceTimestamp} />
                      )}
                    </p>
                  ) : (
                    <p className="inline-grid">
                      <span>Notified by</span>
                      <Timid className="text-xs" text={donation.remittanceAdviceDueNotifyAt} />
                    </p>
                  )}
                </td>
                <td>
                  {donation.settlementId ? (
                    <p className="inline-grid">
                      {donation.status === DonationStatus.SCHEDULED && (
                        <span>{donation.settlementStatus}</span>
                      )}
                      {donation.status === DonationStatus.RELEASED && (
                        <Link
                          href={`/charity/${campaign.charitySlug}?stl=${donation.settlementId}`}
                        >
                          {donation.settlementStatus}
                        </Link>
                      )}
                      <Timid className="text-xs" text={donation.settlementDueAt} />
                    </p>
                  ) : (
                    <p className="inline-grid">
                      <span>Released by</span>
                      <Timid className="text-xs" text={donation.settlementDueAt} />
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </main>
  );
}
