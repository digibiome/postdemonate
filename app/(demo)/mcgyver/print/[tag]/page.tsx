import McGyverReceipt from '@/components/demo/receipt/site/mcgyver';
import { readDonationAmount } from '@/services/tracking/donation';
import { notFound } from 'next/navigation';

export default async function Print({
  params,
}: {
  params: Promise<{ site: string; tag: string }>;
}) {
  const { tag } = await params;
  const amount = await readDonationAmount(decodeURIComponent(tag));
  if (amount === null) notFound();
  return <McGyverReceipt tag={tag} amount={amount} />;
}
