import DateText from '@/components/reports/date-text';
import SummaryFooter from '@/components/reports/footer';
import { RM } from '@/libraries/utilities';
import { PayReport } from '@/services/settlement';
import { SettlementScheduleStatus } from '@prisma/client';
import { addDays } from 'date-fns';

export default function PayFooter({ pay }: { pay: PayReport }) {
  const starting = addDays(pay.createdAt, -1);
  return (
    <SummaryFooter caption="Acknowledgement Report Summary">
      <h2 className="font-semibold">Acknowledgement Report Summary</h2>
      <p>Report reference: {pay.tag}</p>
      <p>
        {pay.charity.name} has {RM(pay.amount)} of donations to be received from the Trustees. All
        the donations between <DateText date={starting} /> and <DateText date={pay.createdAt} /> are
        listed
      </p>
      {pay.status === SettlementScheduleStatus.DUE && (
        <p>
          All donations for {pay.charity.name} between <DateText date={starting} /> and{' '}
          <DateText date={pay.createdAt} /> have been summed up and documented
        </p>
      )}
      {pay.status === SettlementScheduleStatus.NOTIFIED && (
        <p>
          {pay.charity.name} has been informed about the expected donation delivery of total
          donation amount {RM(pay.amount)}
        </p>
      )}
      {pay.status === SettlementScheduleStatus.RELEASED && (
        <p>DonAid has verified the total donation amount received by {pay.charity.name}</p>
      )}
      {pay.status === SettlementScheduleStatus.ANNOUNCED && (
        <p>
          All trackers following this donation have been informed about the donation release to{' '}
          {pay.charity.name}
        </p>
      )}
    </SummaryFooter>
  );
}
