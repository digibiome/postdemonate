import ReceiptFrame, { type ReceiptProps } from '@/components/demo/receipt/site/frame';

export default function MelodiesReceipt({ tag, invert }: ReceiptProps) {
  return (
    <ReceiptFrame
      tag={tag}
      invert={invert}
      message="This QR is your table for the event. You can also scan it for more info about the appeal. And track your donation’s delivery"
    >
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>Table</b> 90
        </p>
      </header>
      <section
        aria-describedby="receipt-title"
        className="border-b border-dashed border-b-current px-4 py-2"
      >
        <h2 id="receipt-title" className="font-bold">
          Melodies for Meals
        </h2>
        <p>Charity Gala</p>
        <p>21 March 2025 · Saturday</p>
        <p>StarHill Banquet KL</p>
      </section>
    </ReceiptFrame>
  );
}
