import PartnerList from '@/components/partners/list';
import { getAllOverviews, getFeaturedOverview } from '@/services/campaign';

export default async function Campaigns() {
  const [featured, partners] = await Promise.all([getFeaturedOverview(), getAllOverviews()]);
  return (
    <PartnerList
      path="campaigns"
      name="Campaign"
      plural="Campaigns"
      featured={featured}
      partners={partners}
    />
  );
}
