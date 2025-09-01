import List from '@/components/donations/lists/base';
import { getDateTimeLocale } from '@/libraries/utilities';
import { Donation } from '@/services/donation';

export default function DelayedList({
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
              title: 'Remittance delayed',
              description: `Expected remittance to the Trustees was absent by the due date`,
            }}
          />
        </li>
      );
    default:
      return;
  }
}
