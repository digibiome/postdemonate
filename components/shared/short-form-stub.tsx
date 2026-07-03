'use client';
import { add } from '@/services/donation-stub';
import { redirect } from 'next/navigation';
// import { useEffect, useState } from 'react';

export default function ShortForm({
  merchantSlug,
  partnershipId,
  pointId,
  amount,
  className,
  children,
}: {
  merchantSlug: string;
  partnershipId: number;
  pointId: number;
  amount: number;
  className?: string;
  children: React.ReactNode;
}) {
  // const [timestamp, setTimestamp] = useState(new Date().toISOString());
  // const [timezone, setTimezone] = useState(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  async function handleDonation() {
    const tag = await add({
      partnershipId: partnershipId,
      pointId: pointId,
      amount: amount,
      // timezone: String(formData.get('timezone')),
      // timestamp: new Date(String(formData.get('timestamp'))),
      timezone: new Intl.DateTimeFormat().resolvedOptions().timeZone,
      timestamp: new Date(),
    });
    redirect(`/${merchantSlug}/thanks?tag=${tag}`);
  }
  // useEffect(() => {
  //   setTimestamp(new Date().toISOString());
  //   setTimezone(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  // }, []);
  return (
    <form action={handleDonation} className={className}>
      {/* <input type="hidden" name="timezone" value={timezone} />
      <input type="hidden" name="timestamp" value={timestamp} /> */}
      {children}
    </form>
  );
}
