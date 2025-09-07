export default function ReportTable({ children }: { children: React.ReactNode }) {
  return (
    <table className="my-5 font-mono text-xs leading-none">
      <tbody>{children}</tbody>
    </table>
  );
}
