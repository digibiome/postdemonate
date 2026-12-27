import { ensureSession } from '@/services/account/session/server';
import { getDonationTag } from '@/services/tracking';
import { notFound, redirect } from 'next/navigation';
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number(decodeURIComponent((await params).id));
  if (!Number.isInteger(id)) return notFound();
  const { user } = await ensureSession();
  const tracking = await getDonationTag(id, user.id);
  if (tracking === null) return notFound();
  redirect(`/donations/${tracking.donationTag}`);
}
