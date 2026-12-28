import { getDonationTag } from '@/services/tracking';
import { notFound, redirect } from 'next/navigation';
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const tracking = await getDonationTag(Number(id));
  if (tracking === null) return notFound();
  redirect(`/donations/${tracking.donationTag}`);
}
