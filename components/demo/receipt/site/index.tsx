import AirMalaysiaReceipt from '@/components/demo/receipt/site/airmalaysia';
import BescoReceipt from '@/components/demo/receipt/site/besco';
import ChrisReceipt from '@/components/demo/receipt/site/chris';
import type { ReceiptProps } from '@/components/demo/receipt/site/frame';
import McGyverReceipt from '@/components/demo/receipt/site/mcgyver';
import MelodiesReceipt from '@/components/demo/receipt/site/melodies';
import type { ShopKey } from '@/components/demo/shops';
import type { ComponentType } from 'react';

const RECEIPTS: Record<ShopKey, ComponentType<ReceiptProps>> = {
  mcgyver: McGyverReceipt,
  airmalaysia: AirMalaysiaReceipt,
  besco: BescoReceipt,
  melodies: MelodiesReceipt,
  chris: ChrisReceipt,
};

export default function SiteReceipt({ shop, ...props }: ReceiptProps & { shop: ShopKey }) {
  const Receipt = RECEIPTS[shop];
  return <Receipt {...props} />;
}
