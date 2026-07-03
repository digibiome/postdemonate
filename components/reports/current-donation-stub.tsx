'use client';
import { progress } from '@/components/donation/progress-stub';
import DonationDialog from '@/components/donation/dialog-stub';
import { DonationContext } from '@/components/reports/context';
import { useContext } from 'react';

export default function CurrentDonation() {
  const donationContext = useContext(DonationContext);
  if (donationContext === undefined) return null;
  const [donation, , isPending] = donationContext;
  if (donation === null) return null;
  return <DonationDialog donation={donation} progress={progress(donation)} isPending={isPending} />;
}
