import DateText from '@/components/reports/date-text';
import SummaryFooter from '@/components/reports/footer';
import { RM } from '@/libraries/utilities';
import { RemReport } from '@/services/remittance';
import { RemittanceStatus } from '@prisma/client';

export default function RemFooter({ rem }: { rem: RemReport }) {
  return (
    <SummaryFooter caption="Remittance Report">
      <h2 className="font-semibold">Remittance Advice Summary</h2>
      <p>Report reference: {rem.tag}</p>
      <p>
        {rem.merchant.name} has {RM(rem.amount)} of donations to be remitted to the Trustees for
        auditing. All the acknowledgement reports between{' '}
        <DateText date={rem.acknowledgementStart} /> and <DateText date={rem.acknowledgementEnd} />{' '}
        are listed
      </p>
      <h3 className="font-semibold">Status</h3>
      {rem.status === RemittanceStatus.ISSUED && (
        <p>
          All donations acknowledged between{' '}
          <DateText date={rem.acknowledgements[0].campaigns[0].dates[0][0].createdAt} /> and{' '}
          <DateText date={rem.createdAt} /> by {rem.merchant.name} have been summed up and
          documented
        </p>
      )}
      {rem.status === RemittanceStatus.NOTIFIED && (
        <p>
          {rem.merchant.name} has been informed about the expected remittance of total donation
          amount to the trustees
        </p>
      )}
      {rem.status === RemittanceStatus.DELAYED && (
        <p>
          {rem.merchant.name} is delayed from remitting the total donation amount to the Trustees
        </p>
      )}
      {rem.status === RemittanceStatus.RECEIVED && (
        <p>
          DonAid has verified the total donation amount received by the trustees from{' '}
          {rem.merchant.name}
        </p>
      )}
      {rem.status === RemittanceStatus.ANNOUNCED && (
        <p>
          All trackers following this donation have been informed about the remittance from{' '}
          {rem.merchant.name} to the trustees
        </p>
      )}
    </SummaryFooter>
  );
}
