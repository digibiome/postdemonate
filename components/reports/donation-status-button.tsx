'use client';
import { useContext } from 'react';
import { DonationContext, DonationStatusContext } from './context';
import { read } from '@/services/donation';

export default function DonationStatusButton({
  className,
  tag,
  children,
}: {
  className?: string;
  tag: string;
  children: React.ReactNode;
}) {
  const [, setDonation] = useContext(DonationContext);
  if (!setDonation) {
    throw new Error('DonationStatusButton must be used within a DonationProvider');
  }
  const donationStatusContext = useContext(DonationStatusContext);
  if (!donationStatusContext) {
    throw new Error('DonationStatusButton must be used within a DonationStatusProvider');
  }
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        setDonation(await read(tag));
        donationStatusContext.current?.showModal();
      }}
    >
      {children}
    </button>
  );
}
