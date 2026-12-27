import ReceiptFrame, { type ReceiptProps } from '@/components/demo/receipt/site/frame';
import { MCGYVER_ORDER } from '@/domain/demo';
import { withDecimals } from '@/libraries/money';
import { notFound } from 'next/navigation';

export default function McGyverReceipt({ tag, amount, invert }: ReceiptProps) {
  if (amount === null) notFound();
  return (
    <ReceiptFrame
      tag={tag}
      invert={invert}
      message="C’mon. To follow your kind donation, just scan me. And see the money arrive."
    >
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>McGyver</b> Mutiara Damansara
        </p>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          Order <span>No: 54</span>
        </p>
      </header>
      <ul className="grid gap-y-2 px-4 py-2">
        <li className="flex justify-between">
          <b>McBurger Set</b>
          {withDecimals(MCGYVER_ORDER.burgerSet)}
        </li>
        <li className="flex justify-between">
          <b>McWhurries</b>
          {withDecimals(MCGYVER_ORDER.mcwhurries)}
        </li>
      </ul>
      <div className="border-b border-dashed border-b-current px-4 py-2 text-end">
        <p>
          <span className="opacity-80">SST (8%)</span> {withDecimals(MCGYVER_ORDER.sst)}
        </p>
        <p>
          <span className="opacity-80">Donation</span> {withDecimals(amount)}
        </p>
        <p>
          <span className="opacity-80">Total</span> {withDecimals(MCGYVER_ORDER.total + amount)}
        </p>
      </div>
    </ReceiptFrame>
  );
}
