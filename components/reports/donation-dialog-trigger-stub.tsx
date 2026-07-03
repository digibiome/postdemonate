'use client';
import { useContext } from 'react';
import { DonationContext } from '@/components/reports/context';
import { DonationDialogStateContext } from '@/components/donation/context-stub';

export default function DonationDialogTrigger({
  className,
  tag,
  children,
}: {
  className?: string;
  tag: string;
  children: React.ReactNode;
}) {
  const donationContext = useContext(DonationContext);
  if (!donationContext) {
    throw new Error('DonationDialogTrigger must be used within a DonationProvider');
  }
  const [, formAction] = donationContext;

  const donationDialogStateContext = useContext(DonationDialogStateContext);
  if (!donationDialogStateContext) {
    throw new Error('DonationDialogTrigger must be used within a DonationDialogProvider');
  }
  const [, setDialogOpen] = donationDialogStateContext;

  return (
    <form className={className} action={formAction}>
      <input type="hidden" name="tag" value={tag} />
      <button type="submit" onClick={() => setDialogOpen(true)}>
        {children}
      </button>
    </form>
  );
}
