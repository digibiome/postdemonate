'use client';
import { Donation } from '@/services/donation';
import { DonationStatus } from '@prisma/client';

export default function DonationStatusProgress({
  className,
  donation,
}: {
  className?: string;
  donation: Donation;
}) {
  function donationProgress(donation: Donation) {
    switch (donation.status) {
      case DonationStatus.ACKNOWLEDGED:
        return 1;
      case DonationStatus.ISSUED:
        return 2;
      case DonationStatus.DELAYED:
        return 2;
      case DonationStatus.REMITTED:
        return 3;
      case DonationStatus.SCHEDULED:
        return 4;
      case DonationStatus.RELEASED:
        return 5;
      default:
        return 0;
    }
  }
  return <span className={className}>{donationProgress(donation)}/5</span>;
}
