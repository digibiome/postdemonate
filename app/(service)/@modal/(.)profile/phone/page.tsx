import ProfileDialog from '@/components/profile/dialog';
import PhoneChangeForm from '@/components/profile/phone-form';
import { ensureSession } from '@/services/account/session/server';
import { redirect } from 'next/navigation';

export default async function PhoneModal() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  return (
    <ProfileDialog title="Change WhatsApp number">
      <p>Your current number remains active until the new number is verified.</p>
      <PhoneChangeForm intercepted />
    </ProfileDialog>
  );
}
