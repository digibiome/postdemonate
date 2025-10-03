export default function ReportHeading({ children }: { children: React.ReactNode }) {
  return (
    <th className="py-2 ps-4 pe-2 align-top leading-[inherit] whitespace-nowrap sm:pe-0 md:ps-9">
      {children}
    </th>
  );
}
