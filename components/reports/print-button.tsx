'use client';
export default function PrintButton({ className }: { className?: string }) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <button className={className} onClick={handlePrint} title="Print Report">
      Print
    </button>
  );
}
