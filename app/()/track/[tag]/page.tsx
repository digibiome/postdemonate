import Description from '@/components/tracking/description';
import Time from '@/components/tracking/time';
import { read } from '@/services/donation';
import { sendAt } from 'cron';
import { formatRelative } from 'date-fns';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';

export default async function Tag({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  const now = new Date();
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/tracking/${tag}`;
  const donation = await read(tag);
  if (!donation) {
    return 'not found';
  }
  const charity = donation.partnership.campaign.charity;
  const merchant = donation.point.site.merchant;
  const ack = donation.acknowledgement;
  const rem = donation.acknowledgement?.remittance;
  const sch = donation.settlementSchedule;

  return (
    <main className="grid">
      <Image
        className="col-start-1 row-start-1 h-[50vh] w-full object-cover sm:col-span-4 sm:mx-4 sm:h-[75vh] sm:w-[calc(100%-2rem)] sm:max-w-screen-xl sm:justify-self-center sm:rounded-md"
        src={`/assets/campaigns/${donation.partnership.campaign.slug}/hero.png`}
        width={720}
        height={240}
        alt=""
      />
      <article className="mx-2 -mt-8 mb-2 grid grid-cols-[1fr_auto] gap-1.5 justify-self-center rounded-md border border-stone-300 bg-stone-50 p-4 sm:col-span-4 sm:grid-cols-[auto_1fr_auto] sm:grid-rows-[auto_1fr] sm:gap-x-8 sm:gap-y-4 sm:p-6">
        <h2 className="relative col-span-2 py-2 text-xl leading-[1.1] sm:col-span-1 sm:text-3xl">
          {donation.partnership.campaign.name}
          <Link
            className="before:absolute before:inset-0"
            href={`/campaigns/${donation.partnership.campaign.slug}`}
          >
            <span className="sr-only">Visit Campaign</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.25"
              stroke="currentColor"
              className="mb-[0.15em] inline-block size-[0.75em] align-middle"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m8.25 4.5 7.5 7.5-7.5 7.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </Link>
        </h2>
        <dl className="order-first sm:row-start-1 sm:row-end-3">
          <dd className="sr-only">Donation Details</dd>
          <dt className="text-2xl leading-none font-semibold sm:text-3xl">{`RM${donation.amount / 100}`}</dt>
          <dt className="text-sm text-stone-500 first-letter:uppercase">
            <time dateTime="">{`${formatRelative(donation.timestamp, now)}`}</time>
          </dt>
        </dl>
        <dl className="col-span-2 flex flex-wrap gap-[0.5em] sm:col-span-1 sm:col-start-2 sm:grid sm:content-start">
          <dd className="sr-only">From</dd>
          <dt className="relative">
            <Image
              className="inline-block"
              src={`/assets/merchants/${donation.point.site.merchant.slug}/logo.png`}
              alt=""
              width={28}
              height={28}
            />
            {` ${donation.point.site.merchant.name}`}
            <Link
              className="before:absolute before:inset-0"
              href={`/merchants/${donation.point.site.merchant.slug}`}
            >
              <span className="sr-only">{`Visit ${donation.point.site.merchant.name}`}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.25"
                stroke="currentColor"
                className="mb-[0.15em] inline-block size-[0.75em] align-middle"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.25 4.5 7.5 7.5-7.5 7.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </Link>
          </dt>
          <dd className="sr-only">To</dd>
          <dt className="relative">
            <Image
              className="inline-block"
              src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
              alt=""
              width={28}
              height={28}
            />
            {` ${donation.partnership.campaign.charity.name}`}
            <Link
              className="before:absolute before:inset-0"
              href={`/charities/${donation.partnership.campaign.charity.slug}`}
            >
              <span className="sr-only">{`Visit ${donation.partnership.campaign.charity.name}`}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.25"
                stroke="currentColor"
                className="mb-[0.15em] inline-block size-[0.75em] align-middle"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.25 4.5 7.5 7.5-7.5 7.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </Link>
          </dt>
        </dl>
        <a className="col-start-2 row-start-1 sm:col-start-3 sm:row-end-3" href={url}>
          <QRCodeSVG
            className="size-10 sm:size-24"
            value={url}
            size={128}
            level={'H'}
            bgColor="transparent"
            imageSettings={{
              src: '/assets/sites/donaid/donaid-qr-logo.svg',
              width: 32,
              height: 32,
              excavate: true,
            }}
          />
        </a>
      </article>
      <p className="px-6 text-center text-xs sm:col-span-4">{tag}</p>
      <aside className="px-2 py-5 text-center sm:col-start-2 sm:my-8 sm:mr-8 sm:text-right">
        <h2 className="mb-3 text-xl leading-[1.1] font-medium">
          Get <strong className="font-script">notified</strong> to see <br />
          the money arrive
        </h2>
        <Link
          className="inline-flex items-center gap-[0.25em] rounded border border-stone-500 px-[0.5em] py-[0.25em]"
          href="#"
        >
          WhatsApp{' '}
          <svg
            className="size-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            height={308}
            width={308}
            viewBox="0 0 308 308"
          >
            <path d="M227.904,176.981c-0.6-0.288-23.054-11.345-27.044-12.781c-1.629-0.585-3.374-1.156-5.23-1.156   c-3.032,0-5.579,1.511-7.563,4.479c-2.243,3.334-9.033,11.271-11.131,13.642c-0.274,0.313-0.648,0.687-0.872,0.687   c-0.201,0-3.676-1.431-4.728-1.888c-24.087-10.463-42.37-35.624-44.877-39.867c-0.358-0.61-0.373-0.887-0.376-0.887   c0.088-0.323,0.898-1.135,1.316-1.554c1.223-1.21,2.548-2.805,3.83-4.348c0.607-0.731,1.215-1.463,1.812-2.153   c1.86-2.164,2.688-3.844,3.648-5.79l0.503-1.011c2.344-4.657,0.342-8.587-0.305-9.856c-0.531-1.062-10.012-23.944-11.02-26.348   c-2.424-5.801-5.627-8.502-10.078-8.502c-0.413,0,0,0-1.732,0.073c-2.109,0.089-13.594,1.601-18.672,4.802   c-5.385,3.395-14.495,14.217-14.495,33.249c0,17.129,10.87,33.302,15.537,39.453c0.116,0.155,0.329,0.47,0.638,0.922   c17.873,26.102,40.154,45.446,62.741,54.469c21.745,8.686,32.042,9.69,37.896,9.69c0.001,0,0.001,0,0.001,0   c2.46,0,4.429-0.193,6.166-0.364l1.102-0.105c7.512-0.666,24.02-9.22,27.775-19.655c2.958-8.219,3.738-17.199,1.77-20.458   C233.168,179.508,230.845,178.393,227.904,176.981z" />
            <path d="M156.734,0C73.318,0,5.454,67.354,5.454,150.143c0,26.777,7.166,52.988,20.741,75.928L0.212,302.716   c-0.484,1.429-0.124,3.009,0.933,4.085C1.908,307.58,2.943,308,4,308c0.405,0,0.813-0.061,1.211-0.188l79.92-25.396   c21.87,11.685,46.588,17.853,71.604,17.853C240.143,300.27,308,232.923,308,150.143C308,67.354,240.143,0,156.734,0z    M156.734,268.994c-23.539,0-46.338-6.797-65.936-19.657c-0.659-0.433-1.424-0.655-2.194-0.655c-0.407,0-0.815,0.062-1.212,0.188   l-40.035,12.726l12.924-38.129c0.418-1.234,0.209-2.595-0.561-3.647c-14.924-20.392-22.813-44.485-22.813-69.677   c0-65.543,53.754-118.867,119.826-118.867c66.064,0,119.812,53.324,119.812,118.867   C276.546,215.678,222.799,268.994,156.734,268.994z" />
          </svg>
        </Link>
      </aside>
      <aside className="p-4 sm:col-span-2 sm:-ml-8">
        <ol>
          <li>
            <Time text={`${formatRelative(donation.timestamp, now)}`} />
            <Description
              imageSrc={`/assets/merchants/${merchant.slug}/logo.png`}
              text={`This donation was made through `}
              linkHref={`/merchants/${merchant.slug}`}
              linkText={` ${donation.point.site.name}`}
            />
            <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
              {`${donation.partnership.message}`}
              <Image
                className="my-4 w-full rounded"
                src={`/assets/campaigns/${donation.partnership.campaign.slug}/${merchant.slug}.png`}
                width={540}
                height={540}
                alt=""
              />
              <a className="" href={`${donation.partnership.url}`}>
                {`${donation.partnership.cta}`}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.25"
                  stroke="currentColor"
                  className="mb-[0.15em] inline-block size-[0.75em]"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </a>
            </p>
          </li>
          <li>
            <Time text={`${formatRelative(donation.timestamp, now)}`} />
            <Description
              text={`${merchant.name} has verified the donation with DonAid`}
              linkHref={`/merchants/${merchant.slug}#ack?ack-id=${ack?.id}&?tag=${tag}`}
              linkText={`View Acknowledgement Report`}
            />
          </li>

          {rem && (
            <li>
              <Time text={`${formatRelative(rem.createdAt, now)}`} />
              <Description
                text={`DonAid has notified ${merchant.name} for remittance`}
                linkHref={`/merchants/${merchant.slug}#rem?rem-id=${rem.id}`}
                linkText={`View Remittance Advice`}
              />
              <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
                {rem.id}
              </p>
            </li>
          )}
          {!rem && (
            <li>
              <Time
                text={`${formatRelative(
                  sendAt(merchant.remittanceAdviceFrequency ?? '').toString(),
                  now,
                )}`}
              />
              <Description text={`DonAid will notify ${merchant.name} for remittance`} />
            </li>
          )}
          {rem?.remittanceRecords && (
            <>
              <li>
                <Time
                  text={`${formatRelative(rem.remittanceRecords[0].bankRecord.timestamp, now)}`}
                />
                <Description
                  text={`${merchant.name} transferred the money to the Trustee clearing account`}
                />
              </li>
              <li>
                <Time text={`${formatRelative(rem.remittanceRecords[0].timestamp, now)}`} />
                <Description
                  text={`DonAid has confirmed the transfer`}
                  linkHref={`/accounting?rec-id=${rem.remittanceRecords[0].bankRecord.id}`}
                  linkText={`View Bank Transaction`}
                />
              </li>
            </>
          )}
          {!rem?.remittanceRecords && (
            <li>
              <Time
                text={`${formatRelative(sendAt(merchant.remittanceDue ?? '').toString(), now)}`}
              />
              <Description text={`${merchant.name} will remit the donation`} />
            </li>
          )}
          {sch && (
            <li>
              <Time text={`${formatRelative(sch.createdAt, now)}`} />
              <Description
                text={`DonAid notified ${charity.name} for the settlement`}
                linkHref={`/charities/${charity.slug}#settlement?sch-id=${sch.id}`}
                linkText={`View Payment Note`}
              />
              <Description
                text={`DonAid sent the payment schedule to the Trustee`}
                linkHref={`/charities/${charity.slug}#settlement?sch-id=${sch.id}`}
                linkText={`View Payment Schedule`}
              />
            </li>
          )}
          {sch?.settlementRecords && (
            <li>
              <Time text={`${formatRelative(sch.settlementRecords[0].timestamp, now)}`} />
              <Description
                text={`Donation has been released`}
                imageSrc={`/assets/charities/${charity.slug}/logo.png`}
                linkHref={`/charities/${charity.slug}`}
                linkText={` ${charity.name}`}
              />
              <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
                {`${donation.partnership.message}`}
                <Image
                  className="my-4 w-full"
                  src={`/campaigns/${donation.partnership.campaign.slug}/${charity.slug}.png`}
                  width={540}
                  height={540}
                  alt=""
                />
                <a className="" href={`${donation.partnership.campaign.url}`}>
                  {`${donation.partnership.campaign.cta}`}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.25"
                    stroke="currentColor"
                    className="mb-[0.15em] inline-block size-[0.75em]"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m8.25 4.5 7.5 7.5-7.5 7.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </a>
              </p>
            </li>
          )}
          {!sch && (
            <li>
              <Time
                text={`${formatRelative(sendAt(donation.partnership.service.trusteeships[0].trustee.org.bankAccounts[0].settlementReconciliationFrequency ?? '').toString(), now)}`}
              />
              <Description
                text={`Donation shall be released`}
                imageSrc={`/assets/charities/${charity.slug}/logo.png`}
                linkHref={`/charities/${charity.slug}`}
                linkText={` ${charity.name}`}
              />
            </li>
          )}
        </ol>
      </aside>
    </main>
  );
}
