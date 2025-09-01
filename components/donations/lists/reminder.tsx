import List from '@/components/donations/lists/base';
import { getDateTimeLocale } from '@/libraries/utilities';
import { Donation } from '@/services/donation';

export default function ReminderList({
  className,
  donation,
  current,
}: {
  className?: string;
  donation: Donation;
  current: number;
}) {
  switch (new Date() > donation.dueRemit) {
    case true:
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
    default:
      return;
  }
}
