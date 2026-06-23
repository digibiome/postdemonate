import AirMalaysia from '@/components/demo/site/airmalaysia';
import { getDemoJourney } from '@/services/demo';

export default async function Page() {
  return <AirMalaysia journey={await getDemoJourney('airmalaysia')} />;
}
