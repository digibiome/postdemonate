'use client';
import { useEffect, useState } from 'react';

export default function DonateForm({
  action,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  const [timestamp, setTimestamp] = useState(new Date().toISOString());
  const [timezone, setTimezone] = useState(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  useEffect(() => {
    setTimestamp(new Date().toISOString());
    setTimezone(new Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);
  return (
    <form action={action} className={className}>
      <input type="hidden" name="timezone" value={timezone} />
      <input type="hidden" name="timestamp" value={timestamp} />
      {children}
    </form>
  );
}
