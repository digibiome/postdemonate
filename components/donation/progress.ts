import { type Donation } from '@/services/reporting/types';
import { DonationStatus } from '@/database/resources/enums';

// current donation progress
export function progress(donation: Donation) {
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
