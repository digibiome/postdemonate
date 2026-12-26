import ReceiptPreview from '@/components/demo/receipt';
import DemoUnavailable from '@/components/demo/unavailable';
import { getDemoJourney } from '@/services/demo';
import { readDonationAmount } from '@/services/tracking/donation';
import { notFound } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const [journey, amount] = await Promise.all([
    getDemoJourney('mcgyver'),
    readDonationAmount(decodeURIComponent(tag)),
  ]);
  if (journey === null) return <DemoUnavailable />;
  if (amount === null) notFound();
  return <ReceiptPreview site={journey} tag={tag} amount={amount} />;
}
