import ReceiptFrame, { type ReceiptProps } from '@/components/demo/receipt/site/frame';

export default function ChrisReceipt({ tag, invert }: ReceiptProps) {
  return (
    <ReceiptFrame
      tag={tag}
      invert={invert}
      message="You can also scan it to follow your donation, and see how it can help Education Outreach volunteers tutoring school children for free."
    >
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>Half Marathon</b> Runner 27
        </p>
      </header>
      <section
        aria-describedby="receipt-title"
        className="border-b border-dashed border-b-current px-4 py-2"
      >
        <h2 id="receipt-title" className="font-bold">
          Fun Run
        </h2>
        <p>11 Sep 2025 · Saturday</p>
        <p>MAEPS Serdang</p>
      </section>
    </ReceiptFrame>
  );
}
