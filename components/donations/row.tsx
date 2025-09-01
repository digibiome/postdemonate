'use client';
import AdviceList from '@/components/donations/lists/advice';
import DelayedList from '@/components/donations/lists/delayed';
import DeliveryList from '@/components/donations/lists/delivery';
import DonationList from '@/components/donations/lists/donation';
import ReminderList from '@/components/donations/lists/reminder';
import RemittanceList from '@/components/donations/lists/remittance';
import Forward from '@/components/graphics/forward';
import Heart from '@/components/graphics/heart';
import Shake from '@/components/graphics/shake';
import { getDateTimeLocale, RM, sentenceCase } from '@/libraries/utilities';
import { TrackerDonation } from '@/services/tracking';
import { DonationStatus } from '@prisma/client';
import clsx from 'clsx';
import Link from 'next/link';
import { useState } from 'react';
import QRCode from '../graphics/qrCode';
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
      case DonationStatus.ACKNOWLEDGED:
        return 1;
      case DonationStatus.ISSUED:
        return 2;
      case DonationStatus.REMITTED:
        return 4;
      case DonationStatus.SCHEDULED:
      case DonationStatus.RELEASED:
        return 5;
      default:
        return 3;
    }
  }
  return (
    <tr
      className={clsx(
        'relative grid grid-cols-1 border-x-[0.5px] border-t-[0.5px] border-b-0 border-stone-300 first:rounded-t last:rounded-b last:border-b-[0.5px] lg:table-row',
        collapsed && 'bg-stone-100',
        !collapsed && 'border-b-[0.5px] border-stone-400 bg-stone-200 lg:bg-stone-100',
        className,
      )}
    >
      <td
        onClick={() => setCollapsed(!collapsed)}
        className={clsx(
          'border-b-[0.5px] border-b-stone-300 px-2.5 py-1.75 lg:min-w-[24ch] lg:whitespace-nowrap',
          !collapsed && 'bg-stone-100 first:rounded-t',
        )}
      >
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5">
          <button className="rounded-full p-1.5" type="button">
            <Forward
              className={clsx('inline-block size-3 transform transition-transform', {
                'rotate-90': !collapsed,
              })}
            />
            <span className="sr-only">{collapsed ? 'Show' : 'Hide'} details</span>
          </button>
          <div className="grid grid-cols-1 pt-1.25 pb-1 align-middle text-[0.8125rem] leading-none">
            <time className="mb-0.25 text-[0.625rem] leading-[1.25] text-stone-500">
              {getDateTimeLocale(donation.timestamp)}
            </time>
            <p className="overflow-x-clip text-ellipsis whitespace-nowrap">
              <span className="font-semibold">{RM(donation.amount)}</span>
              <span className="mx-[0.2em] font-mono">→</span>
              <span>{donation.partnership.campaign.name}</span>
            </p>
          </div>
          <p className="rounded-full border border-current/50 px-1.5 py-0.75 text-xs leading-none text-stone-500">
            {sentenceCase(donation.status)}
          </p>
        </div>
      </td>
      <td
        className={clsx(
          'px-2.5 pt-1.5 pb-0 whitespace-nowrap text-stone-600 lg:table-cell',
          collapsed ? 'hidden' : 'table-cell',
        )}
      >
        <Link href={`/merchants/${donation.partnership.merchant.slug}`}>
          <Shake className="me-2 box-content inline-block size-3.5 rounded-full bg-stone-100 p-1.5 text-stone-500 lg:hidden" />
          <span className="text-sm leading-none">{donation.partnership.merchant.name} </span>
          <span className="rounded border border-current/50 px-1 py-0.5 text-[0.625rem] leading-none lg:hidden">
            Partner
          </span>
        </Link>
      </td>
      <td>
        <ol
          className={clsx(
            'px-2.75 lg:absolute lg:start-0 lg:top-[calc(100%)] lg:z-10 lg:bg-stone-50',
            collapsed ? 'hidden' : 'lg:border-[0.5px] lg:border-stone-400',
          )}
        >
          <DonationList donation={donation} current={progress()} />
          <AdviceList donation={donation} current={progress()} />
          <DelayedList donation={donation} current={progress()} />
          <ReminderList donation={donation} current={progress()} />
          <RemittanceList donation={donation} current={progress()} />
          <DeliveryList donation={donation} current={progress()} />
        </ol>
      </td>

      <td
        className={clsx(
          'p-2.5 whitespace-nowrap text-stone-600',
          collapsed ? 'hidden lg:table-cell' : 'table-cell',
        )}
      >
        <Link href={`/charities/${donation.partnership.campaign.charity.slug}`}>
          <Heart className="me-2 box-content inline-block size-3.5 rounded-full bg-stone-100 p-1.5 text-stone-500 lg:hidden" />
          <span className="text-sm leading-none">
            {donation.partnership.campaign.charity.name}{' '}
          </span>
          <span className="rounded border border-current/50 px-1 py-0.5 text-xs text-[0.625rem] leading-none lg:hidden">
            Charity
          </span>
        </Link>
      </td>
      <td
        className={clsx(
          'px-3 pt-0 pb-2 text-sm last:rounded-b lg:whitespace-nowrap',
          collapsed && 'hidden lg:table-cell',
        )}
      >
        <Link
          className="rounded-md py-2.25 ps-0.75 pe-4 text-xs leading-none text-blue-800"
          href={`/donations/${donation.tag}`}
        >
          <QRCode className="me-3.5 box-content inline-block size-4 align-middle" />
          <span>View donation</span>
          <Forward className="inline-block size-2 align-middle" />
        </Link>
      </td>
    </tr>
  );
}
