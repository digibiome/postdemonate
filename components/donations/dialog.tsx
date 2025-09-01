'use client';
import { DonationDialogStateContext } from '@/components/donations/context';
import AdviceList from '@/components/donations/lists/advice';
import DelayedList from '@/components/donations/lists/delayed';
import DeliveryList from '@/components/donations/lists/delivery';
import DonationList from '@/components/donations/lists/donation';
import ReminderList from '@/components/donations/lists/reminder';
import RemittanceList from '@/components/donations/lists/remittance';
import Forward from '@/components/graphics/forward';
import DonationStatusPara from '@/components/reports/donation-status-para';
import { RM, sentenceCase } from '@/libraries/utilities';
import { Donation } from '@/services/donation';
import { cn } from '@sglara/cn';
import { useContext, useEffect, useRef } from 'react';

export default function DonationDialog({
  donation,
  progress,
}: {
  donation: Donation;
  progress: number;
}) {
  const [dialogOpen, setDialogOpen] = useContext(DonationDialogStateContext) || [false, () => {}];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (dialogOpen) {
      dialogRef.current?.showModal();
      containerRef.current?.animate(
        [
          { transform: 'translateY(100%)', opacity: 0 },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        {
          duration: 300,
          easing: 'ease-in-out',
        },
      );
    } else {
      const animation = containerRef.current?.animate(
        [
          { transform: 'translateY(0)', opacity: 1 },
          { transform: 'translateY(100%)', opacity: 0 },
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
  }, [dialogOpen]);
  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        setDialogOpen(false);
      }}
      className={cn(
        'group fixed inset-0 isolate h-full max-h-full w-full max-w-full flex-col overflow-y-auto transition backdrop:bg-transparent open:flex',
        dialogOpen ? 'bg-stone-700/50' : 'bg-transparent',
      )}
    >
      <button
        className={cn(
          'grid grow items-end px-4 py-3 text-white transition-all transition-discrete focus:outline-none starting:opacity-0',
          dialogOpen
            ? 'opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-current focus-visible:outline-solid'
            : 'opacity-0',
        )}
        type="button"
        onClick={() => setDialogOpen(false)}
      >
        Close
      </button>
      <div className="bg-stone-200" ref={containerRef}>
        <details className="group grid border-t border-t-stone-300 px-5 py-2" id="details">
          <summary className="block">
            <Forward className="me-3 inline-block size-6 rounded-full border border-stone-300 p-1.5 align-middle transition group-open:rotate-90 group-open:border-stone-500" />
            Details
          </summary>
          <div className="mb-3 flex items-stretch gap-2.75">
            <span className="mx-3 w-px bg-gradient-to-b from-stone-500 via-stone-500 to-transparent"></span>
            <div className="pt-1">
              <p className="text-xs leading-[1.15] text-stone-600">{`${RM(donation.amount)} is going to support ${donation.partnership.campaign.charity.name}}`}</p>
              <p className="mt-0.75 text-[0.5rem] leading-[1.15] text-stone-500">{donation.tag}</p>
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
            <span className="text-stone-500">{progress}/3</span>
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
    </dialog>
  );
}
