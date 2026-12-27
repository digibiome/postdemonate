import PartnerList from '@/components/partners/list';
import { getAllOverviews, getFeaturedOverview } from '@/services/merchant';

export default async function Merchants() {
  const [featured, partners] = await Promise.all([getFeaturedOverview(), getAllOverviews()]);
  return (
    <PartnerList
      path="merchants"
      name="Merchant"
      plural="Merchants"
      featured={featured}
      partners={partners}
    />
  );
}
