'use client';
import { DonationDialogStateContext } from '@/components/donation/context-stub';
import AdviceList from '@/components/donation/lists/advice-stub';
import DelayedList from '@/components/donation/lists/delayed-stub';
import DeliveryList from '@/components/donation/lists/delivery-stub';
import DonationList from '@/components/donation/lists/donation-stub';
import ReminderList from '@/components/donation/lists/reminder-stub';
import RemittanceList from '@/components/donation/lists/remittance-stub';
import DonationStatusPara from '@/components/donation/status-para-stub';
import Forward from '@/components/graphics/forward';
import { withCurrency } from '@/libraries/money';
import { sentenceCase } from '@/libraries/text';
import { type Donation } from '@/services/reporting/types';
import { cn } from '@sglara/cn';
import { useContext, useEffect, useRef } from 'react';

export default function DonationDialog({
  donation,
  progress,
  isPending = false,
}: {
  donation: Donation;
  progress: number;
  isPending?: boolean;
}) {
  const [dialogOpen, setDialogOpen] = useContext(DonationDialogStateContext) || [false, () => {}];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isPending) dialogRef.current?.showModal();
    const axis = window.matchMedia('(width >= 40rem)').matches ? 'X' : 'Y';
    if (dialogOpen && isPending === false) {
      dialogRef.current?.showModal();
      containerRef.current?.animate(
        [
          { transform: `translate${axis}(100%)`, opacity: 0 },
          { transform: `translate${axis}(0)`, opacity: 1 },
        ],
        {
          duration: 300,
          easing: 'ease-in-out',
        },
      );
    } else {
      const animation = containerRef.current?.animate(
        [
          { transform: `translate${axis}(0)`, opacity: 1 },
          { transform: `translate${axis}(100%)`, opacity: 0 },
        ],
        {
          duration: 500,
          easing: 'ease-in-out',
        },
      );
      animation?.addEventListener('finish', () => {
        dialogRef.current?.close();
      });
    }
  }, [dialogOpen, isPending]);
  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        setDialogOpen(false);
      }}
      className={cn(
        'group fixed inset-0 isolate h-full max-h-full w-full max-w-full flex-col overflow-y-auto transition backdrop:bg-transparent open:flex sm:open:grid sm:open:grid-cols-[1fr_auto] sm:open:grid-rows-1 sm:open:*:row-[1/-1]',
        dialogOpen ? 'bg-stone-700/50' : 'bg-transparent',
      )}
    >
      <button
        className={cn(
          'flex grow flex-col px-4 py-3 text-white transition-all transition-discrete focus:outline-none sm:flex-row sm:justify-end starting:opacity-0',
          dialogOpen
            ? 'opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-current focus-visible:outline-solid'
            : 'opacity-0',
        )}
        type="button"
        onClick={() => setDialogOpen(false)}
      >
        <span
          className={cn('transition-all duration-150 ease-in-out', isPending ? 'flex-1' : 'grow-0')}
        ></span>
        <span
          className={cn(
            'mt-auto transition sm:m-0',
            isPending ? 'opacity-50 sm:m-auto' : 'opacity-100 sm:[writing-mode:sideways-lr]',
          )}
        >
          {isPending ? 'Loading...' : 'Close'}
        </span>
        <span
          className={cn('transition-all duration-150 ease-in-out', isPending ? 'flex-1' : 'grow-0')}
        ></span>
      </button>
      {isPending === false && (
        <div className="bg-stone-200 sm:w-[40ch] sm:justify-self-end" ref={containerRef}>
          <details className="group grid border-t border-t-stone-300 px-5 py-2" id="details">
            <summary className="block">
              <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
              Details
            </summary>
            <div className="mb-3 flex items-stretch gap-2.75">
              <span className="mx-3 w-px bg-gradient-to-b from-stone-500 via-stone-500 to-transparent"></span>
              <div className="pt-1">
                <p className="text-xs leading-[1.15] text-stone-600">{`${withCurrency(donation.amount)} is going to support ${donation.partnership.campaign.charity.name}}`}</p>
                <p className="mt-0.75 text-[0.5rem] leading-[1.15] text-stone-500">
                  {donation.tag}
                </p>
              </div>
            </div>
          </details>
          <details className="group grid border-t border-t-stone-300 px-5 py-2" id="status">
            <summary className="block">
              <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
              {'Status '}
              <span className="rounded-sm bg-blue-900 px-1.25 py-0.75 text-[0.62rem] text-blue-200">
                {sentenceCase(donation.status)}
              </span>
            </summary>
            <div className="mb-3 flex items-stretch gap-2.75">
              <span className="mx-3 w-px bg-gradient-to-b from-stone-500 via-stone-500 to-transparent"></span>
              <DonationStatusPara
                donation={donation}
                className="pt-1 text-xs leading-[1.25] text-stone-600"
              />
            </div>
          </details>
          <details className="group grid border-t border-t-stone-300 px-5 py-2" id="timeline" open>
            <summary className="block">
              <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
              {'Timeline '}
              <span className="text-stone-500">{progress}/5</span>
            </summary>
            <ol>
              <DonationList donation={donation} current={progress} />
              <AdviceList donation={donation} current={progress} />
              <DelayedList donation={donation} current={progress} />
              <ReminderList donation={donation} current={progress} />
              <RemittanceList donation={donation} current={progress} />
              <DeliveryList donation={donation} current={progress} />
            </ol>
          </details>
        </div>
      )}
    </dialog>
  );
}
