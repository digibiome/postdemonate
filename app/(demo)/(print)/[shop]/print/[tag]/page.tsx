import SiteReceipt from '@/components/demo/receipt/site';
import { isShop, shopMetadata } from '@/components/demo/shops';
import { readDonationAmount } from '@/services/tracking/donation';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

type Props = { params: Promise<{ shop: string; tag: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return shopMetadata((await params).shop, 'print');
}

export default async function Print({ params }: Props) {
  const { shop, tag } = await params;
  if (!isShop(shop)) notFound();
  const amount = await readDonationAmount(decodeURIComponent(tag));
  if (amount === null) notFound();
  return <SiteReceipt shop={shop} tag={tag} amount={amount} />;
}
