import DonationSummaryRoute from '@/components/tracking/donation/summary-route';

export default async function Page({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  return <DonationSummaryRoute tag={tag} intercepted />;
}
