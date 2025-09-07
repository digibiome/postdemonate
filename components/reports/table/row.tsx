export default function ReportRow({ children }: { children: React.ReactNode }) {
  return <tr className="border-b border-b-stone-300 last:border-b-0">{children}</tr>;
}
