import Header from '@/components/shared/header';
import { withCurrency } from '@/libraries/money';
import { ensureSession } from '@/services/account/session/server';
import { readTrackingDonation } from '@/services/tracking/donation';
import { notFound } from 'next/navigation';
import DonationSummary from './summary';
import DonationSummaryDialog from './summary-dialog';

export default async function DonationSummaryRoute({
  tag,
  intercepted = false,
}: {
  tag: string;
  intercepted?: boolean;
}) {
  const { user } = await ensureSession();
  const donation = await readTrackingDonation(tag, user.id);
  if (!donation) notFound();

  const timezone = donation.tracking[0]?.timezone ?? 'Asia/Kuala_Lumpur';
  const amount = withCurrency(donation.amount, ['en-MY', donation.currency ?? 'MYR']);
  const content = <DonationSummary donation={donation} amount={amount} timezone={timezone} />;

  if (intercepted) return <DonationSummaryDialog>{content}</DonationSummaryDialog>;

  return (
    <>
      <Header suffix="Demo" className="mx-auto w-full max-w-3xl sm:px-6" />
      <main className="mx-auto grid w-full max-w-3xl grow place-items-start px-0 py-0 sm:px-6 sm:py-8">
        <form id="donation-summary-dismiss" action={`/donations/${encodeURIComponent(tag)}`} />
        <div className="w-full overflow-hidden shadow-xl sm:w-[720px]">{content}</div>
      </main>
    </>
  );
}
