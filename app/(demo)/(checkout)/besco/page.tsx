import Besco from '@/components/demo/site/besco';
import { shopMetadata } from '@/components/demo/shops';
import { getDemoJourney } from '@/services/demo';

export const metadata = shopMetadata('besco', 'checkout');

export default async function Page() {
  return <Besco journey={await getDemoJourney('besco')} />;
}
