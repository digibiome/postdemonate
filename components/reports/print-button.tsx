'use client';
import Print from '../graphics/print';

export default function PrintButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        window.print();
      }}
      title="Print Report"
    >
      <Print className="size-[1em]" />
      <span className="sr-only">Print</span>
    </button>
  );
}
