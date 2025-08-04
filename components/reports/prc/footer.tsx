import SummaryFooter from '@/components/reports/footer';
import TimeText from '@/components/reports/time-text';
import { PayReceipt } from '@/services/settlement';

export default function PRCFooter({ pay }: { pay: PayReceipt }) {
  return (
    <SummaryFooter caption="Payment Receipt Summary">
      <h2 className="font-semibold">Payment Receipt Summary</h2>
      <p>Report reference: {pay.tag}</p>
      <p>
        This report lists all transactions that have been verified by DonAid released to{' '}
        {pay.charity.name} from the Trustees between{' '}
        <TimeText date={pay.previousReconciliationTimestamp} /> and{' '}
        <TimeText date={pay.reconciliationTimestamp} />
      </p>
    </SummaryFooter>
  );
}
