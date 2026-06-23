import ReceiptPreview from '@/components/demo/receipt';
import DemoUnavailable from '@/components/demo/unavailable';
import { getDemoJourney } from '@/services/demo';

export default async function Page({ params }: { params: Promise<{ tag: string }> }) {
  const [{ tag }, journey] = await Promise.all([params, getDemoJourney('airmalaysia')]);
  return journey === null ? <DemoUnavailable /> : <ReceiptPreview site={journey} tag={tag} />;
}
