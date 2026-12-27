import type { Metadata } from 'next';

export type ReportProps = {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ tag?: string | string[] }>;
};

/** The report's tag, and the donation to highlight in it, from the page's address. */
export async function readReportAddress({ params, searchParams }: ReportProps) {
  const [{ report }, { tag }] = await Promise.all([params, searchParams]);
  return {
    report: decodeURIComponent(report),
    highlightTag: Array.isArray(tag) ? tag[0] : tag,
  };
}

/** A link to a report, which keeps the donation highlighted when there is one. */
export function reportLink(path: string, report: string, highlightTag?: string) {
  const query = highlightTag ? `?tag=${encodeURIComponent(highlightTag)}` : '';
  return `${path}/${encodeURIComponent(report)}${query}`;
}

/** Names the browser tab after the report. */
export function reportMetadata(title: string) {
  return async ({ params }: Pick<ReportProps, 'params'>): Promise<Metadata> => ({
    title: `${decodeURIComponent((await params).report)} | ${title}`,
  });
}
