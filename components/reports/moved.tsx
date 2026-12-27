import { readReportAddress, reportLink, type ReportProps } from '@/components/reports/address';
import { permanentRedirect } from 'next/navigation';

/** Incoming and outgoing reconciliations once had their own addresses. */
export default async function MovedReconciliation(props: ReportProps) {
  const { report, highlightTag } = await readReportAddress(props);
  permanentRedirect(reportLink('/rec', report, highlightTag));
}
