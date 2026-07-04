import PhoneChangeOTPForm from '@/components/profile/phone-otp-form';
import { parsePhoneChangeContext } from '@/components/profile/phone-context';
import { ensureSession } from '@/services/account/session/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function PhoneOTPPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[]; phone?: string | string[] }>;
}) {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  const candidate = parsePhoneChangeContext(await searchParams);
  if (!candidate) redirect('/profile/phone');
  return (
    <main>
      <h1>Verify new WhatsApp number</h1>
      <PhoneChangeOTPForm code={candidate.code} phone={candidate.phone} />
      <p>
        <Link href="/profile/phone">Change number</Link>
      </p>
    </main>
  );
}
