import List from '@/components/donation/lists/base-stub';
import { getDateTimeLocale } from '@/libraries/temporal';
import { Donation } from '@/services/reporting/types';

export default function DelayedList({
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
          title: 'Remittance delayed',
          description: `Expected remittance to the Trustees was absent by the due date`,
        }}
      />
    </li>
  );
}
