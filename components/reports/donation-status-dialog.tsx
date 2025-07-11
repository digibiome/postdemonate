'use client';
import { useContext } from 'react';
import { DonationStatusContext, DonationContext } from './context';
import Image from 'next/image';
import { RM } from '@/libraries/utilities';
import Forward from '../graphics/forward';
import DonationStatusPara from './donation-status-para';
import DonationStatusProgress from './donation-status-progree';
import DonationStatusTimeline from './donation-status-timeline';

export default function DonationStatusDialog() {
  const donationStatus = useContext(DonationStatusContext);
  const [donation, setDonation] = useContext(DonationContext);
  return (
    <dialog ref={donationStatus} className="group overflow-y-hidden overscroll-y-contain">
      <div className="xs:grid-cols-[1fr] fixed inset-0 isolate grid grid-flow-col grid-cols-[auto_1fr] bg-stone-700/75">
        <button
          type="button"
          className="inline-flex items-end justify-center px-3 py-1 text-sm text-stone-50 [writing-mode:vertical-lr]"
          onClick={() => {
            donationStatus?.current?.close();
            if (setDonation) setDonation(null);
          }}
        >
          Close
        </button>
        {donation && (
          <section className="xs:w-sm overflow-y-auto bg-stone-200">
            <details open>
              <summary className="flex gap-1 px-4 py-3.5">
                <span className="font-semibold">Donation</span>
                <span className="text-stone-500">{RM(donation.amount)}</span>
                <Forward
                  strokeWidth={0.75}
                  className="ms-auto size-[1em] rotate-90 rounded-full border border-stone-300 p-0.5 [details[open]_&]:-rotate-90"
                />
              </summary>
              <figure className="grid px-4 [&>*]:col-[1] [&>*]:row-[1]">
                <picture className="z-0 overflow-hidden rounded-xl bg-stone-700">
                  <Image
                    src={`/assets/campaigns/${donation.partnership.campaign.slug}/hero.png`}
                    alt=""
                    width={480}
                    height={144}
                    className="h-36 w-full [mask-image:linear-gradient(to_top,transparent,white)] object-cover"
                  />
                </picture>
                <figcaption className="z-10 grid p-1 text-sm text-stone-600">
                  <dl className="flex flex-col gap-y-2">
                    <div aria-description="Fundraising partner for this donation" className="flex">
                      <dt className="inline-grid aspect-square h-full w-auto shrink-0 place-items-center rounded-lg bg-stone-200 p-1.5">
                        <Image
                          src={`/assets/merchants/${donation.partnership.merchant.slug}/logo.png`}
                          alt=""
                          width={20}
                          height={20}
                        />
                        <span className="sr-only">Partner</span>
                      </dt>
                      <dd className="inline-flex grow items-center gap-x-1 rounded-lg bg-stone-200 px-1.5 py-1">
                        <span className="w-0 max-w-max flex-1 overflow-x-hidden overflow-ellipsis whitespace-nowrap">
                          {donation.partnership.merchant.name}
                        </span>
                        <span className="mt-0.5 rounded-full border border-current/50 px-1.5 py-1 text-xs leading-none text-stone-500">
                          Partner
                        </span>
                      </dd>
                    </div>
                    <div
                      aria-description="Charity campaign which the donation has been made for"
                      className="flex grow items-stretch text-white"
                    >
                      <dt className="grid w-8 shrink-0 justify-center">
                        <span className="border-s-[0.5px] border-s-current"></span>
                        <span className="sr-only">Campaign</span>
                      </dt>
                      <dd className="grow self-end px-1.5 text-xl leading-none">
                        {donation.partnership.campaign.name}
                      </dd>
                    </div>
                    <div aria-description="Charity for this donation" className="flex">
                      <dt className="inline-grid aspect-square h-full w-auto shrink-0 place-items-center rounded-lg bg-stone-200 p-1.5">
                        <Image
                          src={`/assets/charities/${donation.partnership.campaign.charity.slug}/logo.png`}
                          alt=""
                          width={20}
                          height={20}
                        />
                        <span className="sr-only">Charity</span>
                      </dt>
                      <dd className="inline-flex grow items-center gap-x-1 rounded-lg bg-stone-200 px-1.5 py-1">
                        <span className="w-0 max-w-max flex-1 overflow-x-hidden overflow-ellipsis whitespace-nowrap">
                          {donation.partnership.campaign.charity.name}
                        </span>
                        <span className="mt-0.5 rounded-full border border-current/50 px-1.5 py-1 text-xs leading-none text-stone-500">
                          Charity
                        </span>
                      </dd>
                    </div>
                  </dl>
                </figcaption>
              </figure>
              <p className="overflow-x-hidden px-4 py-2 font-mono text-xs leading-none overflow-ellipsis whitespace-nowrap text-stone-500">
                {donation.tag}
              </p>
              <p className="px-4 pb-3.5 text-sm leading-[1.25] text-stone-500">
                A donation of {RM(donation.amount)} has been made via {donation.point.site.name}{' '}
                supporting {donation.partnership.campaign.name} Campaign
              </p>
            </details>
            <details open>
              <summary className="flex gap-1 border-t border-t-stone-300 px-4 py-3.5">
                <span className="font-medium">Status</span>
                <span className="self-baseline rounded-full bg-stone-500 px-1.5 py-0.75 text-[0.6rem] leading-none text-stone-200">
                  {donation.status}
                </span>
                <Forward
                  strokeWidth={0.75}
                  className="ms-auto size-[1em] rotate-90 rounded-full border border-stone-300 p-0.5 [details[open]_&]:-rotate-90"
                />
              </summary>
              <DonationStatusPara donation={donation} />
            </details>
            <details open>
              <summary className="flex gap-1 border-t border-t-stone-300 px-4 py-3.5">
                <span className="font-medium">Timeline</span>
                <DonationStatusProgress donation={donation} />
                <Forward
                  strokeWidth={0.75}
                  className="ms-auto size-[1em] rotate-90 rounded-full border border-stone-300 p-0.5 [details[open]_&]:-rotate-90"
                />
              </summary>
              <DonationStatusTimeline donation={donation} />
            </details>
          </section>
        )}
      </div>
    </dialog>
  );
}
