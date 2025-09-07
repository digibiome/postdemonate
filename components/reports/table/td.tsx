export default function ReportCell({ children }: { children: React.ReactNode }) {
  return (
    <td className="relative py-2 ps-1 pe-4 align-top leading-[inherit] break-words text-stone-500">
      {children}
    </td>
  );
}
