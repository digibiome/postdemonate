import Forward from '@/components/graphics/forward';
import ReportTag from '@/components/reports/tag-stub';
import Link from 'next/link';

export default function StatusLink({
  status,
  report,
}: {
  status: string;
  report?: { tag: string | null; href: string };
}) {
  return (
    <div className="absolute start-1 end-4 inline-flex gap-1 whitespace-nowrap">
      <span className="-my-1 rounded bg-blue-800 px-1.5 py-1 text-blue-100">{status}</span>
      {report?.tag && (
        <Link
          className="xs:max-w-max -my-1 inline-flex flex-1 gap-1 rounded bg-stone-100 py-1 ps-1.5 pe-1.25"
          href={report.href}
        >
          <span className="xs:w-auto w-0 flex-1 overflow-clip overflow-ellipsis">
            <ReportTag tag={report.tag} />
          </span>
          <Forward className="inline-block size-2.25 self-center" />
        </Link>
      )}
    </div>
  );
}
