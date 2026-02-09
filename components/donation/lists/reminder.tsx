import List from '@/components/donations/lists/base';
import { getDateTimeLocale } from '@/libraries/utilities';
import { Donation } from '@/services/reporting/types';

export default function ReminderList({
  className,
  donation,
  current,
}: {
  className?: string;
  donation: Donation;
  current: number;
}) {
  const supp = donation.acknowledgement.remittance?.remittanceSupplementaries;
  if (supp === undefined || supp.length === 0) {
    return;
  }
  return (
    <li className={className}>
      <List
        stage={3}
        current={current}
        details={{
          datestamp: getDateTimeLocale(donation.dueRemit),
          title: 'Remittance reminder issued',
          description: `${donation.partnership.merchant.name} has been reminded to remit donations`,
        }}
        primaryLink={{
          href: `/rmd/${donation.acknowledgement.remittance?.remittanceSupplementaries?.[0]?.tag}?tag=${donation.acknowledgement.tag}`,
          text: 'Remittance Reminder',
        }}
      />
    </li>
  );
}
