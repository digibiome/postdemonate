'use client';
import { getDateTimeLocale, RM } from '@/libraries/utilities';
import { TrackerDonation } from '@/services/tracking';
import { DonationStatus } from '@prisma/client';
import clsx from 'clsx';
import Link from 'next/link';
import { useState } from 'react';
import Forward from '../graphics/forward';
import Heart from '../graphics/heart';
import Shake from '../graphics/shake';
import DeliveryList from './delivery';
import DonationList from './donation';
import FollowButton from './follow-button';
import RemittanceList from './remittance';
export default function DonationRow({
  className,
  donation,
}: {
  className?: string;
  donation: TrackerDonation[0]['donation'];
}) {
  const [collapsed, setCollapsed] = useState(true);
  function progress() {
    switch (donation.status) {
      case DonationStatus.REMITTED:
        return 2;
      case DonationStatus.SCHEDULED:
      case DonationStatus.RELEASED:
        return 3;
      default:
        return 1;
    }
  }
  return (
    <tr
      className={clsx(
        'grid grid-cols-1 rounded-[1.125rem] border border-stone-300 bg-stone-100',
        className,
      )}
    >
      <td
        onClick={() => setCollapsed(!collapsed)}
        className="grid grid-cols-[auto_1fr] gap-x-2 border-b-[0.5px] border-b-stone-300 p-1.5"
      >
        <button className="self-start rounded-full border border-stone-200 p-1.5" type="button">
          <Forward
            className={clsx('size-3 transform transition-transform', { 'rotate-90': !collapsed })}
          />
          <span className="sr-only">{collapsed ? 'Show' : 'Hide'} details</span>
        </button>
        <div className="overflow-hidden text-sm leading-none">
          <p className="overflow-hidden text-ellipsis whitespace-nowrap">
            <span className="font-semibold">{RM(donation.amount)}</span>
            <span className="font-mono"> → </span>
            <span>{donation.partnership.campaign.name}</span>
          </p>
          <p className="text-[0.625rem] leading-[1.25] text-stone-500">
            {getDateTimeLocale(donation.timestamp)}
          </p>
        </div>
      </td>
      {!collapsed && (
        <>
          <td className="bg-stone-200 p-1.5">
            <Shake className="me-2 box-content inline-block size-5 rounded-full bg-stone-100 p-0.75 text-stone-500" />
            <span className="text-sm leading-none">{donation.partnership.merchant.name} </span>
            <span className="rounded border border-current/50 px-1 py-0.5 text-xs leading-none text-stone-600">
              Partner
            </span>
          </td>
          <td className="bg-stone-200 px-1.75">
            <ol>
              <DonationList donation={donation} current={progress()} />
              <RemittanceList donation={donation} current={progress()} />
              <DeliveryList donation={donation} current={progress()} />
            </ol>
          </td>
          <td className="bg-stone-200 p-1.5">
            <Heart className="me-2 box-content inline-block size-5 rounded-full bg-stone-100 p-0.75 text-stone-500" />
            <span className="text-sm leading-none">
              {donation.partnership.campaign.charity.name}{' '}
            </span>
            <span className="rounded border border-current/50 px-1 py-0.5 text-xs leading-none text-stone-600">
              Charity
            </span>
          </td>
          <td className="grid grid-cols-2 border-t-[0.5px] border-t-stone-300 p-0 text-sm text-stone-600">
            <FollowButton
              className="border-e border-e-stone-300 px-4 py-3 font-light"
              tag={donation.tag}
            ></FollowButton>
            <Link className="px-4 py-3 text-center" href={`/donations/${donation.tag}`}>
              View donation
            </Link>
          </td>
        </>
      )}
    </tr>
  );
}
