import McGyver from '@/components/demo/site/mcgyver';
import { getDemoJourney } from '@/services/demo';

export default async function Page() {
  return <McGyver journey={await getDemoJourney('mcgyver')} />;
}
