import SummaryFooter from '@/components/reports/footer';
import SummaryLink from '@/components/reports/summary-link';
import ReportTag from '@/components/reports/tag';
import TimeText from '@/components/reports/time-text';
import { getDate, RM } from '@/libraries/utilities';
import { AckReport } from '@/services/acknowledgment';
import { AcknowledgementStatus } from '@prisma/client';

export default function Footer({ ack }: { ack: AckReport }) {
  return (
    <SummaryFooter caption="Acknowledgement Report Summary">
      <h2 className="font-semibold">Acknowledgement Report Summary</h2>
      <p className="-mx-4 border-b border-b-stone-300 px-4 pb-4">
        <span className="text-xs text-stone-500 uppercase">Report ID:</span>
        <br />
        <ReportTag tag={ack.tag} />
      </p>
      <p>
        All donations that have been acknowledged by {ack.partnership.merchant.name}
        <br />
        Accepted on behalf of {ack.partnership.campaign.charity.name} for{' '}
        {ack.partnership.campaign.name} Campaign
        <br />
        In the period {getDate(ack.createdAt)} between <TimeText date={ack.createdAt} /> and{' '}
        <TimeText date={ack.closedAt} />
      </p>
      <p>Total number of donations: {ack.count}</p>
      <p>Total value of donations: {RM(ack.amount)}</p>
      <p>
        The donation money <AckStatusDescription ack={ack} />
      </p>
      {ack.remittanceTag && (
        <p className="-mx-4 grid gap-y-2 border-t border-t-stone-300 px-4 pt-4">
          Follow the further trail of this report:
          <SummaryLink href={`/rem/${ack.remittanceTag}?tag=${ack.tag}`}>
            Remittance Request
          </SummaryLink>
        </p>
      )}
    </SummaryFooter>
  );
}
function AckStatusDescription({ ack }: { ack: AckReport }) {
  switch (ack.status) {
    case AcknowledgementStatus.REMITTED:
      return `has been remitted to the Trustees`;
    default:
      return `is presently still with ${ack.partnership.merchant.name}`;
  }
}
