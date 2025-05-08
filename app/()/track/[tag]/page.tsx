import Description from '@/components/tracking/description';
import Time from '@/components/shared/time';
import Timid from '@/components/tracking/timid';
import { RM } from '@/libraries/utilities';
import { read } from '@/services/donation';
import Image from 'next/image';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import Follow from '@/components/tracking/follow';

export default async function Tag({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  const url = `${process.env.NEXT_PUBLIC_DEMO_URL}/track/${tag}`;
  const donation = await read(tag);

  return (
    <main className="grid">
      <Image
        className="col-start-1 row-start-1 h-[50vh] w-full object-cover sm:col-span-4 sm:mx-4 sm:h-[75vh] sm:w-[calc(100%-2rem)] sm:max-w-screen-xl sm:justify-self-center sm:rounded-md"
        src={`/assets/campaigns/${donation.campaignSlug}/hero.png`}
        width={720}
        height={240}
        alt=""
      />
      <article className="mx-2 -mt-8 mb-2 grid grid-cols-[1fr_auto] gap-1.5 justify-self-center rounded-md border border-stone-300 bg-stone-50 p-4 sm:col-span-4 sm:grid-cols-[auto_1fr_auto] sm:grid-rows-[auto_1fr] sm:gap-x-8 sm:gap-y-4 sm:p-6">
        <h2 className="relative col-span-2 py-2 text-xl leading-[1.1] sm:col-span-1 sm:text-3xl">
          {donation.campaignName}
          <Link
            className="before:absolute before:inset-0"
            href={`/campaigns/${donation.campaignSlug}`}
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
          <dt className="text-2xl leading-none font-semibold sm:text-3xl">{RM(donation.amount)}</dt>
          <dt className="text-sm text-stone-500">
            <Timid text={donation.timestamp} />
          </dt>
        </dl>
        <dl className="col-span-2 flex flex-wrap gap-[0.5em] sm:col-span-1 sm:col-start-2 sm:grid sm:content-start">
          <dd className="sr-only">From</dd>
          <dt className="relative">
            <Image
              className="inline-block"
              src={`/assets/merchants/${donation.merchantSlug}/logo.png`}
              alt=""
              width={28}
              height={28}
            />
            {` ${donation.merchantName}`}
            <Link
              className="before:absolute before:inset-0"
              href={`/merchants/${donation.merchantSlug}`}
            >
              <span className="sr-only">{`Visit ${donation.merchantName}`}</span>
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
              src={`/assets/charities/${donation.charitySlug}/logo.png`}
              alt=""
              width={28}
              height={28}
            />
            {` ${donation.charityName}`}
            <Link
              className="before:absolute before:inset-0"
              href={`/charities/${donation.charitySlug}`}
            >
              <span className="sr-only">{`Visit ${donation.charityName}`}</span>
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
        <Follow donationId={donation.id} />
      </aside>
      <aside className="p-4 sm:col-span-2 sm:-ml-8">
        <ol>
          <li>
            <Time text={donation.timestamp} />
            <Description
              imageSrc={`/assets/merchants/${donation.merchantSlug}/logo.png`}
              text={`This donation was made through `}
              linkHref={`/merchants/${donation.merchantSlug}`}
              linkText={` ${donation.siteName}`}
            />
            <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
              {`${donation.partnershipMessage}`}
              <Image
                className="my-4 w-full rounded"
                src={`/assets/campaigns/${donation.campaignSlug}/${donation.merchantSlug}.png`}
                width={540}
                height={540}
                alt=""
              />
              <a className="" href={`https://${donation.partnershipMessageUrl}`}>
                {`${donation.partnershipCta}`}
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
            <Time text={donation.timestamp} />
            {donation.acknowledgementId && (
              <Description
                text={`${donation.merchantName} has verified the donation with DonAid`}
                linkHref={`/merchants/${donation.merchantSlug}#ack?ack-id=${donation.acknowledgementId}&?tag=${tag}`}
                linkText={`View Acknowledgement Report`}
              />
            )}
          </li>
          <li>
            {donation.remittanceAdviceTimestamp ? (
              <Time text={donation.remittanceAdviceTimestamp} />
            ) : (
              <Time text={donation.remittanceAdviceDueNotifyAt} />
            )}
            {donation.remittanceId ? (
              <>
                <Description
                  text={`DonAid has notified ${donation.merchantName} for remittance`}
                  linkHref={`/merchants/${donation.merchantSlug}#rem?rem-id=${donation.remittanceId}`}
                  linkText={`View Remittance Advice`}
                />
                <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
                  {donation.remittanceId}
                </p>
              </>
            ) : (
              <Description text={`DonAid will notify ${donation.merchantName} for remittance`} />
            )}
          </li>
          <li>
            {donation.remittanceRecordTimestamp ? (
              <Time text={donation.remittanceRecordTimestamp} />
            ) : (
              <Time text={donation.remittanceNextDueAt} />
            )}
            {donation.remittanceRecordId ? (
              <Description
                text={`DonAid has confirmed the transfer`}
                linkHref={`/accounting?rec-id=${donation.remittanceRecordId}`}
                linkText={`View Bank Transaction`}
              />
            ) : (
              <Description text={`${donation.merchantName} will remit the donation`} />
            )}
          </li>
          <li>
            {donation.settlementScheduleTimestamp ? (
              <Time text={donation.settlementScheduleTimestamp} />
            ) : (
              <Time text={donation.settlementScheduleDueNotifyAt} />
            )}
            {donation.settlementScheduleId ? (
              <Description
                text={`DonAid notified ${donation.charityName} & trustee for the settlement`}
                linkHref={`/charities/${donation.charitySlug}#settlement?sch-id=${donation.settlementScheduleId}`}
                linkText={`View Settlement Schedule`}
              />
            ) : (
              <Description text={`DonAid will schedule donation release`} />
            )}
          </li>
          <li>
            {donation.settlementRecordTimestamp ? (
              <Time text={donation.settlementRecordTimestamp} />
            ) : (
              <Time text={donation.settlementNextDueAt} />
            )}
            {donation.settlementRecordId ? (
              <>
                <Description
                  text={`DonAid has confirmed the release`}
                  linkHref={`/accounting?rec-id=${donation.settlementRecordId}`}
                  linkText={`View Bank Transaction`}
                />
                <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
                  {`${donation.campaignMessage}`}
                  <Image
                    className="my-4 w-full"
                    src={`/campaigns/${donation.campaignSlug}/${donation.charitySlug}.png`}
                    width={540}
                    height={540}
                    alt=""
                  />
                  <a className="" href={`https://${donation.campaignUrl}`}>
                    {`${donation.campaignCta}`}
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
              </>
            ) : (
              <Description text={`Trustee will release the donation`} />
            )}
          </li>
        </ol>
      </aside>
    </main>
  );
}
