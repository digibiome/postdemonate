'use client';
import { DonationContext } from '@/components/reports/context';
import { DonationDialogStateContext } from '@/components/donation/context-stub';
import { type Donation } from '@/services/reporting/types';
import { readDonation } from '@/services/reporting/donation';
import { useActionState, useState } from 'react';

export default function Provider({ children }: { children: React.ReactNode }) {
  const [donation, formAction, isPending] = useActionState(
    async (initialDonation: Donation | null, formData: FormData) => {
      const tag = formData.get('tag');
      if (tag === null || tag === '') return initialDonation;
      return await readDonation(tag as string);
    },
    null as Donation | null,
  );
  const [isOpen, setIsOpen] = useState(false);
  return (
    <DonationContext.Provider value={[donation, formAction, isPending]}>
      <DonationDialogStateContext.Provider value={[isOpen, setIsOpen]}>
        {children}
      </DonationDialogStateContext.Provider>
    </DonationContext.Provider>
  );
}
