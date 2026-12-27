import Chris from '@/components/demo/site/chris';
import { shopMetadata } from '@/components/demo/shops';
import { getDemoJourney } from '@/services/demo';

export const metadata = shopMetadata('chris', 'checkout');

export default async function Page() {
  return <Chris journey={await getDemoJourney('chris')} />;
}
