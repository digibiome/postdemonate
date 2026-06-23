import Melodies from '@/components/demo/site/melodies';
import { getDemoJourney } from '@/services/demo';

export default async function Page() {
  return <Melodies journey={await getDemoJourney('melodies')} />;
}
