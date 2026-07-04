import DeleteAccount from '@/components/profile/delete-account';
import ProfileDialog from '@/components/profile/dialog';
import { ensureSession } from '@/services/account/session/server';
import { redirect } from 'next/navigation';

export default async function DeleteAccountModal() {
  const { user } = await ensureSession();
  if (user.isAnonymous) redirect('/activate?redirect=/profile');
  return (
    <ProfileDialog title="Delete account">
      <DeleteAccount />
    </ProfileDialog>
  );
}
