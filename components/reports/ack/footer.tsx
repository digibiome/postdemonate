import SummaryFooter from '@/components/reports/footer';
import TimeText from '@/components/reports/time-text';
import { getDate, RM } from '@/libraries/utilities';
import { AckReport } from '@/services/acknowledgment';
import { AcknowledgementStatus } from '@prisma/client';
import Link from 'next/link';

export default function AckFooter({ ack }: { ack: AckReport }) {
  return (
    <SummaryFooter caption="Acknowledgement Report Summary">
      <h2 className="font-semibold">Acknowledgement Report Summary</h2>
      <p>Report reference: {ack.tag}</p>
      <p>
        This report lists all donations that have been acknowledged by{' '}
        {ack.partnership.merchant.name} on behalf of {ack.partnership.campaign.charity.name} for{' '}
        {ack.partnership.campaign.name} Campaign on {getDate(ack.createdAt)} between{' '}
        <TimeText date={ack.createdAt} /> and <TimeText date={ack.closedAt} />
      </p>
      {ack.status === AcknowledgementStatus.OPEN && (
        <p>
          This acknowledgement report is still open to log incoming donations until{' '}
          <TimeText date={ack.closedAt} />
        </p>
      )}
      {ack.status === AcknowledgementStatus.CLOSED && (
        <p>
          This acknowledgment report is closed from logging incoming donations. The total number of
          donations acknowledged upon closing is {ack.count} donations, and the total amount
          received is
          {RM(ack.amount)}. It will later be compiled with other acknowledgement reports in one
          remittance advice.
        </p>
      )}
      {ack.status === AcknowledgementStatus.ISSUED && (
        <p>
          The total number of donations acknowledged for this report is {ack.count} donations, and
          the total amount received is {RM(ack.amount)}. This acknowledgement report has been
          compiled in a remittance advice with reference{' '}
          <Link href={`/rem/${ack.remittanceTag}`}>{ack.remittanceTag}</Link> for the fundraising
          partner to send the total donation amount to the trustees
        </p>
      )}
      {ack.status === AcknowledgementStatus.REMITTED && (
        <p>
          The total number of donations acknowledged for this report is {ack.count} donations, and
          the total amount received is {RM(ack.amount)}. The trustees have received the total
          donation amount. Refer the remittance advice{' '}
          <Link href={`/rem/${ack.remittanceTag}`}>{ack.remittanceTag}</Link> for further audit
          trail
        </p>
      )}
    </SummaryFooter>
  );
}
