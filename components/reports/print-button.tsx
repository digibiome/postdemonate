'use client';
import Print from '../graphics/print';

export default function PrintButton() {
  return (
    <button
      type="button"
      className="rounded-xl border border-stone-300 bg-stone-200 px-2 py-1"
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
