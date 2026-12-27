import ReceiptPreview from '@/components/demo/receipt';
import { isShop, shopMetadata } from '@/components/demo/shops';
import DemoUnavailable from '@/components/demo/unavailable';
import { getDemoJourney } from '@/services/demo';
import { readDonationAmount } from '@/services/tracking/donation';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

type Props = { params: Promise<{ shop: string; tag: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return shopMetadata((await params).shop, 'receipt');
}

export default async function Page({ params }: Props) {
  const { shop, tag } = await params;
  if (!isShop(shop)) notFound();
  const [journey, amount] = await Promise.all([
    getDemoJourney(shop),
    readDonationAmount(decodeURIComponent(tag)),
  ]);
  if (journey === null) return <DemoUnavailable />;
  if (amount === null) notFound();
  return <ReceiptPreview shop={shop} site={journey} tag={tag} amount={amount} />;
}
