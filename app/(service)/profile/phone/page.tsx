import PhoneChangeForm from '@/components/profile/phone-form';
import { ensureSession } from '@/services/account/session/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function PhonePage() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  return (
    <main>
      <h1>Change WhatsApp number</h1>
      <p>Your current number remains active until the new number is verified.</p>
      <PhoneChangeForm />
      <p>
        <Link href="/profile">Cancel</Link>
      </p>
    </main>
  );
}
