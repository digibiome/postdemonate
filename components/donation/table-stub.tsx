'use client';
import { Donation } from '@/services/reporting/types';
import clsx from 'clsx';
import DonationRow from './row-stub';
export default function DonationTable({
  className,
  donations,
}: {
  className?: string;
  donations: Donation[];
}) {
  return (
    <div className="grid grid-cols-1">
      <table className={clsx(className, 'grid grid-cols-1 md:table')}>
        <tbody className="grid px-4 md:table-row-group">
          {donations.map((donation) => (
            <DonationRow key={donation.tag} donation={donation} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
