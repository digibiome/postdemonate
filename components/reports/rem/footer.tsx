import DateText from '@/components/reports/date-text';
import SummaryFooter from '@/components/reports/footer';
import ReportTag from '@/components/reports/tag';
import { RM } from '@/libraries/utilities';
import { RemReport } from '@/services/remittance';

export default function Footer({ rem }: { rem: RemReport }) {
  console.log(rem.acknowledgements);
  return (
    <SummaryFooter caption="Remittance Request Summary">
      <h2 className="font-semibold">Remittance Request Summary</h2>
      <p className="-mx-4 border-b border-b-stone-300 px-4 pb-4">
        <span className="text-xs text-stone-500 uppercase">Report ID:</span>
        <br />
        <ReportTag tag={rem.tag} />
      </p>
      <p>
        In the period from <DateText date={rem.acknowledgementStart} /> to{' '}
        <DateText date={rem.createdAt} /> {rem.merchant.name} has acknowledged a total of{' '}
        {rem.count} donations, in the {rem.acknowledgementCount} ACK Reports.
      </p>
      <p>
        This Request is for the donation total of {RM(rem.amount)} to be remitted to the Trustees,
        quoting bank transfer reference {rem.tag} on or before <DateText date={rem.dueBy} />
      </p>
      <p>
        All stakeholders, including trackers and{' '}
        {Object.values(rem.acknowledgements)[0].charityName} may access this report
      </p>
    </SummaryFooter>
  );
}
