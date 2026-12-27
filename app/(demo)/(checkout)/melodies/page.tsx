import Melodies from '@/components/demo/site/melodies';
import { shopMetadata } from '@/components/demo/shops';
import { getDemoJourney } from '@/services/demo';

export const metadata = shopMetadata('melodies', 'checkout');

export default async function Page() {
  return <Melodies journey={await getDemoJourney('melodies')} />;
}
