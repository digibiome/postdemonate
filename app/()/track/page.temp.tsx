import AuthDialogTrigger from '@/components/auth/dialog-trigger';
import Forward from '@/components/graphics/forward';
import QRCode from '@/components/graphics/qrCode';
import Stack from '@/components/graphics/stack';
import Table from '@/components/graphics/table';
import SearchTag from '@/components/shared/search';
import PlainTimeDate from '@/components/tracking/plain-timedate';
import { auth } from '@/libraries/auth';
import { getFutureDate, RM } from '@/libraries/utilities';
import { getTrackerDonations } from '@/services/tracking';
import { headers } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';

export default async function Track() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (session === null) {
    return (
      <main className="flex items-start justify-between px-5 py-3 lg:px-14">
        <p>Log in to view the donations you're following</p>
        <AuthDialogTrigger className="inline-block text-end font-medium">
          Login
          <Forward className="inline-block size-3 align-middle" />
        </AuthDialogTrigger>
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
            <AuthDialogTrigger className="col-[2] border-y-[0.5px] border-y-stone-300 py-1 pe-5 text-end lg:hidden">
              {session.user.name}
              <Forward className="inline-block size-3 align-middle" />
            </AuthDialogTrigger>
            <SearchTag
              className="col-[1/3] row-[2] mx-5 my-2 lg:col-[2] lg:row-[1]"
              placeholder="Got a tracking reference?"
            />
          </header>
          <div className="columns-1 space-y-4 px-5 py-3 text-stone-600 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5">
            {tracking.map(({ donation }) =>
              donation.partnership.service.trusteeships[0].bankAccount ? (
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
                  <p className="relative isolate flex gap-1 border-y-[0.5px] border-y-stone-300 bg-stone-100 px-1.5 py-3">
                    <Link href={`/track/${donation.tag}`}>
                      <span className="absolute inset-0 z-0 rounded-xl"></span>
                      <QRCode className="box-content size-8 p-1 text-stone-500" strokeWidth={1} />
                    </Link>
                    <span className="grid grow">
                      <span className="text-xl leading-none font-semibold">
                        {RM(donation.amount)}
                        <span className="ms-1 text-xs leading-none text-stone-500">
                          {donation.status}
                        </span>
                      </span>
                      <Link
                        href={`/campaigns/${donation.partnership.campaign.slug}`}
                        className="relative z-10 text-xs leading-none"
                      >
                        {donation.partnership.campaign.name}
                      </Link>
                    </span>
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
                        <Link href={`/merchants/${donation.partnership.merchant.slug}`}>
                          {donation.partnership.merchant.name}
                        </Link>
                        <span className="text-xs leading-none text-stone-500">
                          Verified <PlainTimeDate date={donation.timestamp} />
                        </span>
                      </span>
                      <Forward
                        className="box-content size-3 rotate-90 cursor-pointer rounded-full border-[0.5px] border-stone-300 p-3 transition-transform group-open:-rotate-90"
                        strokeWidth={1}
                      />
                    </summary>
                    <div className="py-2">
                      <p className="relative flex items-center gap-2 px-1.5">
                        <Table className="box-content size-4.5 p-2.5 text-stone-500" />
                        {donation.acknowledgement.remittance ? (
                          <Link
                            href={`/rem/${donation.acknowledgement.remittance.tag}`}
                            className="text-sm leading-none"
                          >
                            <span className="inset-o absolute"></span>
                            {donation.acknowledgement.remittance.status}
                            <span className="text-stone-500 italic">
                              <PlainTimeDate date={donation.acknowledgement.remittance.createdAt} />
                            </span>
                          </Link>
                        ) : (
                          <span className="grid gap-y-0.5 text-xs leading-none">
                            <span className="text-sm leading-none text-stone-500">
                              <PlainTimeDate
                                date={getFutureDate(
                                  donation.partnership.merchant.remittanceAdviceFrequency,
                                  donation.timestamp,
                                )}
                              />
                            </span>
                            Remittance advice
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-2 px-1.5">
                        <Stack className="box-content size-4.5 p-2.5 text-stone-500" />
                        {donation.settlementSchedule ? (
                          <Link
                            href={`/sch/${donation.settlementSchedule.tag}`}
                            className="grid gap-y-0.5 text-xs leading-none"
                          >
                            <span className="inset-o absolute"></span>
                            <span className="text-sm leading-none text-stone-500">
                              <PlainTimeDate date={donation.settlementSchedule.createdAt} />
                            </span>
                            {donation.settlementSchedule.status}
                          </Link>
                        ) : (
                          <span className="grid gap-y-0.5 text-xs leading-none">
                            <span className="text-sm leading-none text-stone-500">
                              <PlainTimeDate
                                date={getFutureDate(
                                  donation.partnership.service.trusteeships[0].bankAccount
                                    .settlementScheduleFrequency,
                                  donation.timestamp,
                                )}
                              />
                            </span>
                            Settlement advice
                          </span>
                        )}
                      </p>
                    </div>
                  </details>
                  <p className="relative flex gap-1 rounded-b-[1.125rem] border-y-[0.5px] border-y-stone-300 bg-stone-100 px-1.5 py-3">
                    <Image
                      className="object-contain p-1.5"
                      src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
                      alt=""
                      width={40}
                      height={40}
                    />
                    <span className="grid grow items-center">
                      <Link
                        href={`/charities/${donation.partnership.campaign.charity.slug}`}
                        className="leading-none"
                      >
                        <span className="absolute inset-0 rounded-b-xl"></span>
                        {donation.partnership.campaign.charity.name}
                      </Link>
                      {donation.settlementSchedule?.releasedAt ? (
                        <span className="leading none text-xs text-stone-500">
                          <PlainTimeDate date={donation.settlementSchedule?.releasedAt} />
                        </span>
                      ) : (
                        <span className="leading none text-xs text-stone-500">
                          <PlainTimeDate date={donation.dueRelease} />
                        </span>
                      )}
                    </span>
                  </p>
                </article>
              ) : (
                <p key={donation.tag}>Trustee has no bank account</p>
              ),
            )}
          </div>
        </main>
      )}
    </>
  );
}
