import type { TrackingDonation } from '@/services/tracking/donation';
import { cn } from '@sglara/cn';
import { statusView } from './functions';

export default function DonationStatus({
  donation,
  timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur',
}: {
  donation: TrackingDonation;
  timezone?: string;
}) {
  const status = statusView(donation, timezone);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-[19px] items-baseline justify-between gap-3">
        <h2
          id="current-status"
          className="text-ink-soft text-base leading-none font-semibold tracking-[-0.01em]"
        >
          Donation status
        </h2>
        <span
          className={cn(
            'rounded border-[0.5px] px-1.5 py-[3px] text-xs leading-[1.05] font-medium',
            status.tone === 'warning'
              ? 'border-orange-400 bg-orange-50/50 text-orange-600 dark:bg-orange-400/10 dark:text-orange-400'
              : 'border-brand bg-brand-500/5 text-brand',
          )}
        >
          {status.label}
        </span>
      </div>
      <p className="text-ink text-sm leading-[1.35] font-normal tracking-[-0.01em]">
        {status.description}
      </p>
    </div>
  );
}
