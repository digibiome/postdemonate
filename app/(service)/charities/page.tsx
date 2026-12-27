import PartnerList from '@/components/partners/list';
import { getAllOverviews, getFeaturedOverview } from '@/services/charity';

export default async function Charities() {
  const [featured, partners] = await Promise.all([getFeaturedOverview(), getAllOverviews()]);
  return (
    <PartnerList
      path="charities"
      name="Charity"
      plural="Charities"
      featured={featured}
      partners={partners}
    />
  );
}
