import ReceiptFrame, { type ReceiptProps } from '@/components/demo/receipt/site/frame';

export default function AirMalaysiaReceipt({ tag, invert }: ReceiptProps) {
  return (
    <ReceiptFrame
      tag={tag}
      invert={invert}
      message="Thanks for helping us support the Penang Children's Home with your airmiles donation. Scan the code or follow the link to learn more: and See The Money Arrive"
    >
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>AirMalaysia</b> Receipt
        </p>
      </header>
      <ul className="grid gap-y-2 px-4 pt-2">
        <li className="flex justify-between">
          <b>Fare</b>
          RM771.00
        </li>
        <li className="flex justify-between">
          <b>Point donation</b>
          RM7.71
        </li>
      </ul>
      <p className="border-b border-dashed border-b-current px-4 pb-2.5">
        771 points @ RM 0.01/point
      </p>
    </ReceiptFrame>
  );
}
