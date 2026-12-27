import AirMalaysia from '@/components/demo/site/airmalaysia';
import { shopMetadata } from '@/components/demo/shops';
import { getDemoJourney } from '@/services/demo';

export const metadata = shopMetadata('airmalaysia', 'checkout');

export default async function Page() {
  return <AirMalaysia journey={await getDemoJourney('airmalaysia')} />;
}
