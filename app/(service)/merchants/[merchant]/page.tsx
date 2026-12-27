import Flag from '@/components/graphics/flag';
import Money from '@/components/graphics/money';
import QRCode from '@/components/graphics/qrCode';
import PartnerProfile from '@/components/partners/profile';
import { withCurrency } from '@/libraries/money';
import { getDetails } from '@/services/merchant';
import { notFound } from 'next/navigation';

export default async function Merchant({ params }: { params: Promise<{ merchant: string }> }) {
  const merchant = await getDetails(decodeURIComponent((await params).merchant));
  if (!merchant) notFound();
  return (
    <PartnerProfile
      path="merchants"
      name="Merchant"
      partner={merchant}
      logo
      contact="merchant@postdonate.com"
      numbers={[
        { icon: QRCode, text: `${merchant.donationCount} donations` },
        { icon: Money, text: `${withCurrency(merchant.donationTotal)} collected` },
        { icon: Flag, text: `${merchant.campaignCount} campaigns` },
      ]}
    />
  );
}
