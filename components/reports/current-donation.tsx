'use client';
import { progress } from '@/components/donations/progress';
import DonationDialog from '@/components/donations/dialog';
import { DonationContext } from '@/components/reports/context';
import { useContext } from 'react';

export default function CurrentDonation() {
  const donationContext = useContext(DonationContext);
  if (donationContext === undefined) return null;
  const [donation, , isPending] = donationContext;
  if (donation === null) return null;
  return <DonationDialog donation={donation} progress={progress(donation)} isPending={isPending} />;
}
