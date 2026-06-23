import Chris from '@/components/demo/site/chris';
import { getDemoJourney } from '@/services/demo';

export default async function Page() {
  return <Chris journey={await getDemoJourney('chris')} />;
}
