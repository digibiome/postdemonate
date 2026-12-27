import Flag from '@/components/graphics/flag';
import Money from '@/components/graphics/money';
import QRCode from '@/components/graphics/qrCode';
import PartnerProfile from '@/components/partners/profile';
import { withCurrency } from '@/libraries/money';
import { getDetails } from '@/services/charity';
import { notFound } from 'next/navigation';

export default async function Charity({ params }: { params: Promise<{ charity: string }> }) {
  const charity = await getDetails(decodeURIComponent((await params).charity));
  if (!charity) notFound();
  return (
    <PartnerProfile
      path="charities"
      name="Charity"
      partner={charity}
      logo
      contact="campaign@postdonate.com"
      numbers={[
        { icon: QRCode, text: `${charity.donationCount} donations` },
        { icon: Money, text: `${withCurrency(charity.donationTotal)} collected` },
        { icon: Flag, text: `${charity.campaignCount} campaigns` },
      ]}
    />
  );
}
