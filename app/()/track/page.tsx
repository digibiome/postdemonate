import Forward from '@/components/graphics/forward';
import QRCode from '@/components/graphics/qrCode';
import Stack from '@/components/graphics/stack';
import Table from '@/components/graphics/table';
import SearchTag from '@/components/shared/search';
import PlainTimeDate from '@/components/tracking/plain-timedate';
import { auth } from '@/libraries/auth';
import { RM } from '@/libraries/utilities';
import { getTrackerDonations } from '@/services/tracking';
import { getFutureMatches } from '@datasert/cronjs-matcher';
import { headers } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';

export default async function Track() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (session === null) {
    return (
      <main className="flex justify-between px-5 py-3 lg:justify-start lg:px-14">
        <p>Log in to view the donations you're following</p>
        <Link className="inline-block text-end font-medium lg:hidden" href="/account">
          Login
          <Forward className="inline-block size-3 align-middle" />
        </Link>
      </main>
    );
  }
  const tracking = await getTrackerDonations(session.user.id);

  return (
    <>
      {tracking[0] === undefined ? (
        <main>
          <p className="px-5 py-3 lg:px-14">You're not following any donations</p>;
        </main>
      ) : (
        <main className="grid grid-rows-[auto_1fr] lg:px-10">
          <header className="grid">
            <hgroup className="border-y-[0.5px] border-y-stone-300 py-2 ps-5 leading-tight lg:flex lg:items-center lg:gap-x-2 lg:border-y-0">
              <h1>Tracking</h1>
              <p className="text-stone-500">
                {tracking.length} donation{tracking.length > 1 && 's'}
              </p>
            </hgroup>
            <Link
              className="col-[2] border-y-[0.5px] border-y-stone-300 py-1 pe-5 text-end lg:hidden"
              href="/account"
            >
              {session ? session.user.name : `Login`}
              <Forward className="inline-block size-3 align-middle" />
            </Link>
            <SearchTag
              className="col-[1/3] row-[2] mx-5 my-2 lg:col-[2] lg:row-[1]"
              placeholder="Got a tracking reference?"
            />
          </header>
          <div className="columns-1 space-y-4 px-5 py-3 text-stone-600 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5">
            {tracking.map(({ donation }) => (
              <article
                key={donation.tag}
                className="w-full break-inside-avoid rounded-[1.125rem] border-[0.5px] border-stone-300"
              >
                <Link href={`/campaigns/${donation.partnership.campaign.slug}`}>
                  <Image
                    className="h-auto w-full rounded-t-[1.125rem]"
                    src={`/assets/campaigns/${donation.partnership.campaign.slug}/hero.png`}
                    width={640}
                    height={440}
                    alt=""
                  />
                </Link>
                <p className="flex gap-1 border-y-[0.5px] border-y-stone-300 bg-stone-100 px-1.5 py-3">
                  <Link href={`/track/${donation.tag}`}>
                    <QRCode className="box-content size-8 p-1 text-stone-500" strokeWidth={1} />
                  </Link>
                  <Link
                    className="grid grow"
                    href={`/campaigns/${donation.partnership.campaign.slug}`}
                  >
                    <span className="text-xl leading-none font-semibold">
                      {RM(donation.amount)}
                      <span className="ms-1 text-xs leading-none text-stone-500">
                        {donation.status}
                      </span>
                    </span>
                    <span className="text-xs leading-none">
                      {donation.partnership.campaign.name}
                    </span>
                  </Link>
                </p>
                <details className="group">
                  <summary className="pointer-none: flex list-none gap-1 bg-stone-100 px-1.5 py-3">
                    <Link href={`/merchants/${donation.partnership.merchant.slug}`}>
                      <Image
                        className="object-contain p-1.5"
                        src={`/assets/merchants/${donation.partnership.merchant.slug}/logo.png`}
                        alt=""
                        width={40}
                        height={40}
                      />
                    </Link>
                    <span className="grid grow leading-none">
                      {donation.partnership.merchant.name}
                      <span className="text-xs leading-none text-stone-500">
                        Verified <PlainTimeDate text={donation.timestamp.toISOString()} />
                      </span>
                    </span>
                    <Forward
                      className="box-content size-3 rotate-90 cursor-pointer rounded-full border-[0.5px] border-stone-300 p-3 transition-transform group-open:-rotate-90"
                      strokeWidth={1}
                    />
                  </summary>
                  {donation.acknowledgement && (
                    <div className="py-2">
                      <p className="flex items-center gap-2 px-1.5">
                        <Table className="box-content size-4.5 p-2.5 text-stone-500" />
                        {donation.acknowledgement.remittance ? (
                          <span className="text-sm leading-none">
                            {donation.acknowledgement.remittance.status}
                            <span className="text-stone-500 italic">
                              <PlainTimeDate
                                text={donation.acknowledgement.remittance.createdAt.toISOString()}
                              />
                            </span>
                          </span>
                        ) : (
                          <span className="grid gap-y-0.5 text-xs leading-none">
                            <span className="text-sm leading-none text-stone-500">
                              <PlainTimeDate
                                text={
                                  getFutureMatches(
                                    donation.partnership.merchant.remittanceAdviceFrequency || '',
                                    {
                                      startAt: donation.timestamp.toISOString(),
                                      matchCount: 1,
                                    },
                                  )[0]
                                }
                              />
                            </span>
                            Remittance advice
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-2 px-1.5">
                        <Stack className="box-content size-4.5 p-2.5 text-stone-500" />
                        {donation.settlementSchedule ? (
                          <span className="grid gap-y-0.5 text-xs leading-none">
                            <span className="text-sm leading-none text-stone-500">
                              <PlainTimeDate
                                text={donation.settlementSchedule.createdAt.toISOString()}
                              />
                            </span>
                            {donation.settlementSchedule.status}
                          </span>
                        ) : (
                          <span className="grid gap-y-0.5 text-xs leading-none">
                            <span className="text-sm leading-none text-stone-500">
                              <PlainTimeDate
                                text={
                                  getFutureMatches(
                                    donation.partnership.service.trusteeships[0].trustee.org
                                      .bankAccounts[0].settlementScheduleFrequency || '',
                                    {
                                      startAt: donation.timestamp.toISOString(),
                                      matchCount: 1,
                                    },
                                  )[0]
                                }
                              />
                            </span>
                            Settlement schedule
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                </details>
                <p className="flex gap-1 rounded-b-[1.125rem] border-y-[0.5px] border-y-stone-300 bg-stone-100 px-1.5 py-3">
                  <Image
                    className="object-contain p-1.5"
                    src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
                    alt=""
                    width={40}
                    height={40}
                  />
                  <span className="grid grow items-center">
                    <span className="leading-none">
                      {donation.partnership.campaign.charity.name}
                    </span>
                    {donation.settlementSchedule ? (
                      <span className="leading none text-xs text-stone-500">
                        <PlainTimeDate
                          text={donation.settlementSchedule.settlementRecords[0].timestamp.toISOString()}
                        />
                      </span>
                    ) : (
                      <></>
                    )}
                  </span>
                </p>
              </article>
            ))}
          </div>
        </main>
      )}
    </>
  );
}
