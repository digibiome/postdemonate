import ReceiptFrame, { type ReceiptProps } from '@/components/demo/receipt/site/frame';
import { BESCO_ORDER } from '@/domain/demo';
import { withDecimals } from '@/libraries/money';

export default function BescoReceipt({ tag, invert }: ReceiptProps) {
  return (
    <ReceiptFrame
      tag={tag}
      invert={invert}
      message="Scan the code to learn more about Verdant’s support for Watergate Foundation. And to See The Money Arrive"
    >
      <header>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          <b>Besco</b> Sri Alam
        </p>
        <p className="flex justify-between border-b border-dashed border-b-current px-4 py-2">
          Receipt <span>No: 67</span>
        </p>
      </header>
      <ul className="grid gap-y-2 px-4 py-2">
        <li className="flex justify-between">
          <b>Breadwinner Loaf</b>
          {withDecimals(BESCO_ORDER.loaf)}
        </li>
        <li className="flex justify-between">
          <b>Bigg's Butter</b>
          {withDecimals(BESCO_ORDER.butter)}
        </li>
        <li className="flex justify-between">
          <b>Verdant Drinking Water</b>
          {withDecimals(BESCO_ORDER.water)}
        </li>
      </ul>
      <div className="border-b border-dashed border-b-current px-4 py-2 text-end">
        <p>
          <span className="opacity-80">SST (8%)</span> {withDecimals(BESCO_ORDER.sst)}
        </p>
        <p>
          <span className="opacity-80">Total</span> {withDecimals(BESCO_ORDER.total)}
        </p>
        <p>
          <span className="opacity-80">Donation from Verdant</span> 1.00
        </p>
      </div>
    </ReceiptFrame>
  );
}
