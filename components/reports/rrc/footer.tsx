import SummaryFooter from '@/components/reports/footer';
import TimeText from '@/components/reports/time-text';
import { RemReceipt } from '@/services/remittance';

export default function RemFooter({ rem }: { rem: RemReceipt }) {
  return (
    <SummaryFooter caption="Remittance Receipt Summary">
      <h2 className="font-semibold">Remittance Receipt Summary</h2>
      <p>Report reference: {rem.tag}</p>
      <p>
        This report lists all transactions that have been verified by DonAid from{' '}
        {rem.merchant.name} between <TimeText date={rem.previousReconciliationTimestamp} /> and{' '}
        <TimeText date={rem.reconciliationTimestamp} />
      </p>
    </SummaryFooter>
  );
}
