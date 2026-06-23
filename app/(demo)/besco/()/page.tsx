import Besco from '@/components/demo/site/besco';
import { getDemoJourney } from '@/services/demo';

export default async function Page() {
  return <Besco journey={await getDemoJourney('besco')} />;
}
