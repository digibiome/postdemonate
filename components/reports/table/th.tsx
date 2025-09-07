export default function ReportHeading({ children }: { children: React.ReactNode }) {
  return (
    <th className="space-x-1 py-2 ps-4 pe-0 align-top leading-[inherit] whitespace-nowrap md:ps-9">
      {children}
    </th>
  );
}
