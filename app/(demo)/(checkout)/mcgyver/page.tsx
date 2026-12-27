import McGyver from '@/components/demo/site/mcgyver';
import { shopMetadata } from '@/components/demo/shops';
import { getDemoJourney } from '@/services/demo';

export const metadata = shopMetadata('mcgyver', 'checkout');

export default async function Page() {
  return <McGyver journey={await getDemoJourney('mcgyver')} />;
}
