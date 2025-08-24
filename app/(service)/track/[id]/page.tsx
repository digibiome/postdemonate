import { tag as getTag } from '@/services/tracking';
import { redirect } from 'next/navigation';

export default async function Tag({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeURIComponent((await params).id);
  const donation = (await getTag(id)).donation;
  const tag = donation.tag;
  redirect(`/donations/${tag}`);
}
