import DateText from '@/components/reports/date-text';
import SummaryFooter from '@/components/reports/footer';
import { RM } from '@/libraries/utilities';
import { RemReminder } from '@/services/remittance';

export default function RMDFooter({ rmd }: { rmd: RemReminder }) {
  return (
    <SummaryFooter caption="Remittance Reminder Summary">
      <h2 className="font-semibold">Remittance Reminder Summary</h2>
      <p>Remittance reference: {rmd.remittance.tag}</p>
      <p>Reminder reference: {rmd.tag}</p>
      <p>
        Remittance is delayed from the original date of {<DateText date={rmd.remittance.dueBy} />}.{' '}
        The sum of {RM(rmd.remittance.balance)} was due into the Trustee clearing account.
      </p>
    </SummaryFooter>
  );
}
