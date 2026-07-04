import ProfileDialog from '@/components/profile/dialog';
import PhoneChangeOTPForm from '@/components/profile/phone-otp-form';
import { parsePhoneChangeContext } from '@/components/profile/phone-context';
import { ensureSession } from '@/services/account/session/server';
import { redirect } from 'next/navigation';

export default async function PhoneOTPModal({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[]; phone?: string | string[] }>;
}) {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  const candidate = parsePhoneChangeContext(await searchParams);
  if (!candidate) redirect('/profile/phone');
  return (
    <ProfileDialog title="Verify new WhatsApp number">
      <PhoneChangeOTPForm code={candidate.code} phone={candidate.phone} intercepted />
    </ProfileDialog>
  );
}
