'use client';
import { Session } from '@/libraries/globals';
import clsx from 'clsx';
import DonationRow from './row';
export default function DonationTable({
  className,
  session,
}: {
  className?: string;
  session: Session;
}) {
  return (
    <table className={clsx(className, 'grid grid-cols-1')}>
      <tbody className="grid gap-2 px-4">
        {session.tracking.map(({ donation }) => (
          <DonationRow key={donation.tag} donation={donation} />
        ))}
      </tbody>
    </table>
  );
}
