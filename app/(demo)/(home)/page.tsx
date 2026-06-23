import DemoHome from '@/components/demo/home';
import { listDemoJourneys } from '@/services/demo';

export default async function Home() {
  const journeys = await listDemoJourneys();
  return <DemoHome journeys={journeys} />;
}
